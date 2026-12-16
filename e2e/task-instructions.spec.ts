import type { Page } from '@playwright/test'
import {
  createEditorChallenge,
  createEditorTask,
  expect,
  OSM_NODE_ID,
  test,
} from './helpers/editor'
import { startMapping } from './helpers/task'

const CHALLENGE_INSTRUCTION =
  'Visit **{{name}}** (ref {{ref}}){{nope}}. Task {{#mrTaskId}} is {{#osmType}} {{#osmId}}. ' +
  '[Look it up](https://example.com/search?q={{name}}&ref={{ref}})'

const instructions = (page: Page) => page.getByRole('tabpanel', { name: 'Instructions' })

test('instructions stay filled in once the mapper starts working the task', async ({
  mapper,
  request,
  project,
}) => {
  const challenge = await createEditorChallenge(request, project.id, {
    instruction: CHALLENGE_INSTRUCTION,
  })
  const task = await createEditorTask(request, challenge.id)

  await startMapping(mapper.page, task.id)
  await expect(instructions(mapper.page)).toContainText(
    `Visit Spring & Well (ref 42). Task ${task.id} is node ${OSM_NODE_ID}.`
  )
})
