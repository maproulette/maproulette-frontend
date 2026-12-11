import type { Page } from '@playwright/test'
import { expect, pickOption, readChallengeV3, test } from './helpers/challenge'

async function openEditForm(page: Page, challengeId: number, name: string) {
  await page.goto(`/manage/challenge/${challengeId}/edit`)
  await expect(page.getByRole('heading', { name: 'Challenge Editor' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByLabel('Name')).toHaveValue(name, { timeout: 15_000 })
}

test('editing every field saves each one', async ({ page, request, challenge }) => {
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

  await page.getByRole('button', { name: 'Update Challenge' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challenge.id}$`), {
    timeout: 30_000,
  })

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
})
