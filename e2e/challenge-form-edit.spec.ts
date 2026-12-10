import type { Page } from '@playwright/test'
import { challengeTasks, runSql } from './fixtures'
import { expect, pickOption, readChallengeV3, test, updateChallenge } from './helpers/challenge'

async function openEditForm(page: Page, challengeId: number, name: string) {
  await page.goto(`/manage/challenge/${challengeId}/edit`)
  await expect(page.getByRole('heading', { name: 'Challenge Editor' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByLabel('Name')).toHaveValue(name, { timeout: 15_000 })
}

async function saveEdits(page: Page, challengeId: number) {
  await page.getByRole('button', { name: 'Update Challenge' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challengeId}$`), {
    timeout: 30_000,
  })
}

test('editing every field saves each one and the form reloads with them', async ({
  page,
  request,
  challenge,
}) => {
  const name = `${challenge.name} (edited)`
  await openEditForm(page, challenge.id, challenge.name)

  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Description').fill('Edited description.')
  await page.getByLabel('Instructions').fill('Edited instructions for {{name}}.')
  await pickOption(page, 'Difficulty', 'Easy')
  await page.getByLabel('Changeset comment').fill('Edited changeset')
  await page.getByLabel('Changeset source').fill('Mapillary')
  await page.getByRole('radio', { name: 'Pick from the imagery index' }).check()
  await page.getByRole('button', { name: 'Imagery layer' }).click()
  await page.getByRole('combobox', { name: /^Search .* layers$/ }).fill('esri world imagery')
  await page.getByRole('option', { name: 'Esri World Imagery', exact: true }).click()

  await saveEdits(page, challenge.id)

  expect(await readChallengeV3(request, challenge.id)).toMatchObject({
    name,
    description: 'Edited description.',
    instruction: 'Edited instructions for {{name}}.',
    difficulty: 'easy',
    changeset_comment: 'Edited changeset',
    changeset_source: 'Mapillary',
    imagery: 'EsriWorldImagery',
  })
  await expect(page.getByRole('complementary')).toContainText('Edited description.')

  await openEditForm(page, challenge.id, name)
  await expect(page.getByLabel('Description')).toHaveValue('Edited description.')
  await expect(page.getByLabel('Instructions')).toHaveValue('Edited instructions for {{name}}.')
  await expect(page.getByLabel('Changeset comment')).toHaveValue('Edited changeset')
  await expect(page.getByLabel('Changeset source')).toHaveValue('Mapillary')
  await expect(page.getByLabel('Difficulty')).toHaveText('Easy')
  await expect(page.getByRole('radio', { name: 'Pick from the imagery index' })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Imagery layer' })).toHaveText('Esri World Imagery')
})

test('renaming a challenge leaves its other settings alone', async ({
  page,
  request,
  challenge,
}) => {
  await updateChallenge(request, challenge.id, { difficulty: 3 })
  runSql(`UPDATE challenges SET imagery = 'King_WA_2021' WHERE id = ${challenge.id}`)
  const before = await readChallengeV3(request, challenge.id)

  await openEditForm(page, challenge.id, challenge.name)
  await page.getByLabel('Name').fill(`${challenge.name} renamed`)
  await saveEdits(page, challenge.id)

  const after = await readChallengeV3(request, challenge.id)
  expect(after).toEqual({
    ...before,
    name: `${challenge.name} renamed`,
    modified_at: after.modified_at,
    viewer: after.viewer,
  })
  expect(after.imagery).toBe('King_WA_2021')
})

test('choosing no imagery clears the stored one', async ({ page, request, challenge }) => {
  runSql(`UPDATE challenges SET imagery = 'Bing' WHERE id = ${challenge.id}`)

  await openEditForm(page, challenge.id, challenge.name)
  await page.getByRole('radio', { name: 'None', exact: true }).check()
  await saveEdits(page, challenge.id)

  expect((await readChallengeV3(request, challenge.id)).imagery).toBeNull()
})

test('the edit form shows the task source read-only, links to its tasks page, and keeps the tasks on save', async ({
  page,
  request,
  challenge,
  task,
}) => {
  await openEditForm(page, challenge.id, challenge.name)

  await expect(page.getByText('The tasks come from a GeoJSON file.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Update tasks' })).toHaveAttribute(
    'href',
    `/manage/challenge/${challenge.id}/tasks`
  )
  await page.getByLabel('Description').fill('Edited with tasks in place.')
  await saveEdits(page, challenge.id)

  expect((await challengeTasks(request, challenge.id)).map((t) => t.id)).toEqual([task.id])
  const stored = await readChallengeV3(request, challenge.id)
  expect(stored.description).toBe('Edited with tasks in place.')
  expect(stored.metadata).toEqual({})
})

test('an edit with a required field emptied is not saved', async ({ page, request, challenge }) => {
  const before = await readChallengeV3(request, challenge.id)
  await openEditForm(page, challenge.id, challenge.name)

  await page.getByLabel('Instructions').fill('')
  await page.getByLabel('Changeset source').fill('   ')
  await page.getByRole('button', { name: 'Update Challenge' }).click()

  await expect(page.getByText('Instructions are required').first()).toBeVisible()
  await expect(page.getByText('A changeset source is required').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '2 fields need attention' })).toBeVisible()
  await expect(page).toHaveURL(/\/edit$/)

  const after = await readChallengeV3(request, challenge.id)
  expect(after.instruction).toBe(before.instruction)
  expect(after.changeset_source).toBe(before.changeset_source)
})

test('cancelling an edit returns to the challenge without saving', async ({
  page,
  request,
  challenge,
}) => {
  await openEditForm(page, challenge.id, challenge.name)
  await page.getByLabel('Name').fill(`${challenge.name} never saved`)

  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challenge.id}$`))
  expect((await readChallengeV3(request, challenge.id)).name).toBe(challenge.name)
})

test('the update button stays disabled until something changes', async ({ page, challenge }) => {
  await openEditForm(page, challenge.id, challenge.name)
  const update = page.getByRole('button', { name: 'Update Challenge' })

  await expect(update).toBeDisabled()
  await page.getByLabel('Description').fill('Something new')
  await expect(update).toBeEnabled()
})
