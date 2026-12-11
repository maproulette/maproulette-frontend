import { uniqueName } from './fixtures'
import { expect, pickOption, readChallenge, readChallengeV3, test } from './helpers/challenge'
import { openDetailsStep, submitAndReadId } from './helpers/challengeSources'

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
})
