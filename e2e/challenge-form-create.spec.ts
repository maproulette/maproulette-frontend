import type { Page } from '@playwright/test'
import { uniqueName } from './fixtures'
import {
  BASEMAP_CUSTOM,
  BASEMAP_IDENTIFIED,
  expect,
  pickOption,
  readChallenge,
  readChallengeKeywords,
  test,
} from './helpers/challenge'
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

test('creating a challenge stores every field the form offers', async ({
  page,
  request,
  project,
  team,
}) => {
  const name = uniqueName('e2e-created')
  await openDetailsStep(page, project.id)

  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Description').fill('Springs that need checking.')
  await page.getByLabel('Instructions').fill('Check the spring at {{name}} is still there.')
  await pickOption(page, 'Difficulty', 'Expert')
  await pickOption(page, 'How should your Challenge be Categorized?', 'Water')
  await page.getByLabel('Additional Categorization Keywords').fill('springs,e2e')
  await page.getByLabel('Changeset comment').fill('Checked springs')
  await page.getByLabel('Changeset source').fill('Esri; survey')
  await page.getByRole('button', { name: new RegExp(team.name) }).click()
  await pickOption(page, 'Challenge basemap', 'Bing Aerial')
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()

  const id = await submitAndReadId(page)

  const stored = await readChallenge(request, id)
  expect(stored).toMatchObject({
    name,
    parent: project.id,
    description: 'Springs that need checking.',
    instruction: 'Check the spring at {{name}} is still there.',
    difficulty: 3,
    checkinComment: 'Checked springs #maproulette',
    checkinSource: 'Esri; survey',
    defaultBasemap: BASEMAP_IDENTIFIED,
    defaultBasemapId: 'Bing Aerial',
    ownerTeamId: team.id,
    enabled: true,
  })
  expect(await readChallengeKeywords(request, id)).toEqual(['e2e', 'natural', 'springs', 'water'])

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

  expect((await readChallenge(request, id)).checkinComment).toBe('Checked springs #MapRoulette')
})

test('a custom basemap stores its tile template', async ({ page, request, project }) => {
  const template = 'https://tiles.example.com/imagery/{z}/{x}/{y}.png'
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-custom-basemap'))

  await expect(page.getByLabel('Custom basemap URL')).toHaveCount(0)
  await pickOption(page, 'Challenge basemap', 'Custom tile layer...')
  await page.getByLabel('Custom basemap URL').fill(template)

  const id = await submitAndReadId(page)

  expect(await readChallenge(request, id)).toMatchObject({
    defaultBasemap: BASEMAP_CUSTOM,
    customBasemap: template,
  })
})

test('a challenge with no team, basemap or keywords stores them as unset', async ({
  page,
  request,
  project,
}) => {
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, uniqueName('e2e-plain'))

  const id = await submitAndReadId(page)

  const stored = await readChallenge(request, id)
  expect(stored.ownerTeamId ?? null).toBeNull()
  expect(stored.defaultBasemap ?? -1).toBe(-1)
  expect(stored.difficulty).toBe(2)
  expect(await readChallengeKeywords(request, id)).toEqual([])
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

test('a second challenge with the same name is refused and the form stays open', async ({
  page,
  request,
  project,
  challenge,
}) => {
  await openDetailsStep(page, project.id)
  await fillRequiredFields(page, challenge.name)

  await page.getByRole('button', { name: 'Create Challenge' }).click()

  await expect(page.getByText('Challenge could not be created')).toBeVisible({ timeout: 15_000 })
  await expect(
    page.getByText('A challenge with this name already exists in this project')
  ).toBeVisible()
  await expect(page.getByRole('alert')).toContainText(
    `Challenge with name ${challenge.name} already exists`
  )
  await expect(page).toHaveURL(/\/manage\/challenge\/new/)
  await expect(page.getByLabel('Name')).toHaveValue(challenge.name)
  expect((await getProjectChallenges(request, project.id)).map((c) => c.id)).toEqual([challenge.id])
})
