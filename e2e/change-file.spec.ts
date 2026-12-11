import type { TestTask } from './fixtures'
import { test as base, createEditorChallenge, createEditorTask, expect } from './helpers/editor'
import { startMapping } from './helpers/task'

const CHANGE_XML =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<osmChange version="0.6" generator="MapRoulette e2e">' +
  '<create><node id="-1" lat="37.6866588" lon="-95.454772" version="0">' +
  '<tag k="amenity" v="bench"/></node></create>' +
  '</osmChange>'

const changeFileWork = {
  meta: { version: 2, type: 2 },
  file: {
    type: 'xml',
    format: 'osc',
    encoding: 'base64',
    content: Buffer.from(CHANGE_XML).toString('base64'),
  },
}

const test = base.extend<{ changeFileTask: TestTask }>({
  changeFileTask: async ({ request, project }, use) => {
    const challenge = await createEditorChallenge(request, project.id)
    await use(await createEditorTask(request, challenge.id, { cooperativeWork: changeFileWork }))
  },
})

test('Edit in new JOSM layer loads the task area and imports the task change file', async ({
  mapper,
  josmCommands: commands,
  changeFileTask,
}) => {
  const { page } = mapper
  const id = changeFileTask.id
  await startMapping(page, id)

  await expect(async () => {
    commands.length = 0
    await page
      .getByRole('button', { name: 'Open in another editor, or change the default' })
      .click()
    await page.getByRole('menuitem').filter({ hasText: 'Edit in new JOSM layer' }).first().click()
    await expect
      .poll(() => commands.map((command) => command.pathname), { timeout: 5_000 })
      .toEqual(expect.arrayContaining(['/load_and_zoom', '/import']))
  }).toPass({ timeout: 40_000 })

  const paths = commands.map((command) => command.pathname)
  expect(paths.indexOf('/load_and_zoom')).toBeLessThan(paths.indexOf('/import'))

  const load = commands.find((command) => command.pathname === '/load_and_zoom')
  expect(load?.searchParams.get('new_layer')).toBe('true')
  expect(load?.searchParams.get('layer_name')).toBe(`MR Task ${id} OSM Data`)

  const changeImport = commands.find((command) => command.pathname === '/import')
  expect(changeImport?.searchParams.get('new_layer')).toBe('true')
  expect(changeImport?.searchParams.get('layer_name')).toBe(`MR Task ${id} Changes`)
  const changeUrl = new URL(changeImport?.searchParams.get('url') ?? '')
  expect(changeUrl.pathname).toBe(`/api/v2/task/${id}/cooperative/change/task_${id}_change.osc`)
})
