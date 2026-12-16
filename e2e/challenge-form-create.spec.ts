import { uniqueName } from './fixtures'
import { expect, expectSavedFields, fillChallengeFields, test } from './helpers/challenge'
import { openDetailsStep, submitAndReadId } from './helpers/challengeSources'

test('creating a challenge stores every field the form offers, in the chosen project', async ({
  page,
  project,
}) => {
  const fields = {
    name: uniqueName('e2e-created'),
    description: 'Springs that need checking.',
    instructions: 'Check the spring at {{name}} is still there.',
    difficulty: 'Expert',
    changesetComment: 'Checked springs',
    changesetSource: 'Esri; survey',
    imagery: 'Bing Maps Aerial',
  }
  await openDetailsStep(page, project.id)
  await fillChallengeFields(page, fields)
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()

  const id = await submitAndReadId(page)
  await expect(page.getByRole('heading', { name: fields.name }).first()).toBeVisible({
    timeout: 15_000,
  })

  await page.goto(`/manage/project/${project.id}`)
  await expect(page.getByText(fields.name)).toBeVisible({ timeout: 20_000 })

  await expectSavedFields(page, id, {
    ...fields,
    changesetComment: `${fields.changesetComment} #maproulette`,
  })
})
