import type { Page } from '@playwright/test'
import {
  test as base,
  createProject,
  deleteProject,
  expect,
  type TestProject,
  uniqueName,
} from '../fixtures'

async function pickOption(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label).click()
  await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click()
}

export interface ChallengeFields {
  name: string
  description: string
  instructions: string
  difficulty: string
  changesetComment: string
  changesetSource: string
  imagery: string
}

export async function fillChallengeFields(page: Page, fields: ChallengeFields) {
  await page.getByLabel('Name').fill(fields.name)
  await page.getByLabel('Description').fill(fields.description)
  await page.getByLabel('Instructions').fill(fields.instructions)
  await pickOption(page, 'Difficulty', fields.difficulty)
  await page.getByLabel('Changeset comment').fill(fields.changesetComment)
  await page.getByLabel('Changeset source').fill(fields.changesetSource)
  await page.getByRole('radio', { name: 'Pick from the imagery index' }).check()
  await page.getByRole('button', { name: 'Imagery layer' }).click()
  await page.getByRole('combobox', { name: /^Search .* layers$/ }).fill(fields.imagery)
  await page.getByRole('option', { name: fields.imagery, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Imagery layer' })).toHaveText(fields.imagery)
}

export async function openEditForm(page: Page, challengeId: number, name: string) {
  await page.goto(`/manage/challenge/${challengeId}/edit`)
  await expect(page.getByRole('heading', { name: 'Challenge Editor' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByLabel('Name')).toHaveValue(name, { timeout: 15_000 })
}

export async function expectSavedFields(page: Page, challengeId: number, fields: ChallengeFields) {
  await openEditForm(page, challengeId, fields.name)
  await expect(page.getByLabel('Description')).toHaveValue(fields.description)
  await expect(page.getByLabel('Instructions')).toHaveValue(fields.instructions)
  await expect(page.getByLabel('Difficulty')).toHaveText(fields.difficulty)
  await expect(page.getByLabel('Changeset comment')).toHaveValue(fields.changesetComment)
  await expect(page.getByLabel('Changeset source')).toHaveValue(fields.changesetSource)
  await expect(page.getByRole('button', { name: 'Imagery layer' })).toHaveText(fields.imagery)
}

export const test = base.extend<{ otherProject: TestProject }>({
  otherProject: async ({ request }, use) => {
    const project = await createProject(request, { name: uniqueName('e2e-other-project') })
    await use(project)
    await deleteProject(request, project.id)
  },
})

export { expect }
