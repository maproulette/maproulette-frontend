import type { Page } from '@playwright/test'
import { uniqueName } from './fixtures'
import { expect, pickOption, readChallenge, readChallengeV3, test } from './helpers/challenge'
import { openDetailsStep, startCreate, submitAndReadId } from './helpers/challengeSources'
import { getProjectChallenges } from './helpers/project'

async function fillRequiredFields(page: Page, name: string) {
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Description').fill('Springs that need checking.')
  await page.getByLabel('Instructions').fill('Check the spring is still there.')
  await page.getByLabel('Changeset comment').fill('Checked springs')
  await page.getByLabel('Changeset source').fill('Bing')
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()
}

test('creating a challenge stores every field the form offers, in the chosen project', async ({
  page,
  request,
  project,
}) => {
  const name = uniqueName('e2e-created')
  await openDetailsStep(page, project.id)

  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Description').fill('Springs that need checking.')
  await page.getByLabel('Instructions').fill('Check the spring at {{name}} is still there.')
  await pickOption(page, 'Difficulty', 'Expert')
  await page.getByLabel('Changeset comment').fill('Checked springs')
  await page.getByLabel('Changeset source').fill('Esri; survey')
  await page.getByRole('radio', { name: 'Pick from the imagery index' }).check()
  await page.getByRole('button', { name: 'Imagery layer' }).click()
  await page.getByRole('combobox', { name: /^Search .* layers$/ }).fill('bing aerial')
  await page.getByRole('option', { name: 'Bing Maps Aerial' }).click()
  await expect(page.getByRole('button', { name: 'Imagery layer' })).toHaveText('Bing Maps Aerial')
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()

  const id = await submitAndReadId(page)

  expect(await readChallengeV3(request, id)).toMatchObject({
    name,
    description: 'Springs that need checking.',
    instruction: 'Check the spring at {{name}} is still there.',
    difficulty: 'expert',
    changeset_comment: 'Checked springs #maproulette',
    changeset_source: 'Esri; survey',
    imagery: 'Bing',
    visibility: 'public',
  })
  expect((await readChallenge(request, id)).parent).toBe(project.id)

  await expect(page.getByRole('heading', { name }).first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Expert').first()).toBeVisible()
})

test('a changeset comment that already has the #maproulette hashtag is not given a second one', async ({
  page,
  request,
  project,
}) => {
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-hashtag'))
  await page.getByLabel('Changeset comment').fill('Checked springs #MapRoulette')

  const id = await submitAndReadId(page)

  expect((await readChallengeV3(request, id)).changeset_comment).toBe(
    'Checked springs #MapRoulette'
  )
})

test('custom imagery stores its tile template', async ({ page, request, project }) => {
  const template = 'https://tiles.example.com/imagery/{z}/{x}/{y}.png'
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-custom-basemap'))

  await expect(page.getByRole('textbox', { name: 'Tile URL' })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Use a custom tile URL' }).check()
  await page.getByRole('textbox', { name: 'Tile URL' }).fill(template)

  const id = await submitAndReadId(page)

  expect((await readChallengeV3(request, id)).imagery).toBe(template)
})

test('a challenge with no imagery stores none', async ({ page, request, project }) => {
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-plain'))

  const id = await submitAndReadId(page)

  expect(await readChallengeV3(request, id)).toMatchObject({ imagery: null, difficulty: 'normal' })
})

test('a challenge with no project stays in the home project', async ({
  page,
  request,
  project,
}) => {
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-home'))
  await page.getByRole('button', { name: 'No project' }).click()

  const id = await submitAndReadId(page)

  expect((await readChallenge(request, id)).parent).not.toBe(project.id)
  expect((await readChallengeV3(request, id)).visibility).toBe('public')
})

test('submitting an incomplete form names every missing field and creates nothing', async ({
  page,
  request,
  project,
}) => {
  await openDetailsStep(page, project.id)
  await page.getByLabel('Name').fill('ab')
  await page.getByRole('button', { name: 'Create Challenge' }).click()

  const messages = [
    'Challenge name must be at least 3 characters',
    'Description is required',
    'Instructions are required',
    'A changeset comment is required',
    'A changeset source is required',
    'You must read and accept the Automated Edits code of conduct',
  ]
  for (const message of messages) {
    await expect(page.getByText(message).first()).toBeVisible()
  }

  await page.getByRole('button', { name: '6 fields need attention' }).click()
  const summary = page.getByRole('dialog', { name: 'Fields that need attention' })
  for (const message of messages) {
    await expect(summary.getByRole('button', { name: message })).toBeVisible()
  }
  await page.keyboard.press('Escape')

  await expect(page).toHaveURL(/\/manage\/challenge\/new/)
  expect(await getProjectChallenges(request, project.id)).toEqual([])
})

test('each source leads to its own step, and going back returns to the choice', async ({
  page,
  project,
}) => {
  await startCreate(page, project.id, 'GeoJSON')
  await expect(page.getByText('Upload a GeoJSON file')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()

  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await page.getByRole('radio', { name: /^An Overpass query/ }).check()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Create tasks from an Overpass query')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Query' })).toBeVisible()

  await page.goBack()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^An Overpass query/ })).toBeChecked()
})
