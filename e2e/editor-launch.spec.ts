import type { Page } from '@playwright/test'
import { TASK_POINT } from './fixtures'
import {
  CHECKIN_SOURCE,
  expect,
  expectedComment,
  expectNearTask,
  hashParams,
  OSM_NODE_ID,
  runtimeEnv,
  test,
} from './helpers/editor'
import { startMapping } from './helpers/task'

const menuItem = (page: Page, label: string) =>
  page.getByRole('menuitem').filter({ hasText: label })

const openEditorMenu = (page: Page) =>
  page.getByRole('button', { name: 'Open in another editor, or change the default' }).click()

async function launchInNewTab(page: Page, label: string) {
  const popup = page.waitForEvent('popup')
  await openEditorMenu(page)
  await menuItem(page, label).first().click()
  return (await popup).url()
}

const expectBoundsAroundTask = (params: URLSearchParams) => {
  expect(Number(params.get('left'))).toBeLessThan(TASK_POINT[0])
  expect(Number(params.get('right'))).toBeGreaterThan(TASK_POINT[0])
  expect(Number(params.get('bottom'))).toBeLessThan(TASK_POINT[1])
  expect(Number(params.get('top'))).toBeGreaterThan(TASK_POINT[1])
}

test('iD opens on openstreetmap.org with the task element, map, comment and source', async ({
  mapper,
  editorTask,
}) => {
  const { page } = mapper
  const env = await runtimeEnv(page)
  await startMapping(page, editorTask.task.id)

  await expect(async () => {
    const url = new URL(await launchInNewTab(page, 'Edit in iD'))
    expect(`${url.origin}${url.pathname}`).toBe(env.idEditorUrl)
    expect(url.searchParams.get('editor')).toBe('id')
    expect(url.searchParams.get('node')).toBe(String(OSM_NODE_ID))
    const hash = hashParams(url.toString())
    expect(hash.get('comment')).toBe(
      expectedComment(env, editorTask.challenge.id, editorTask.task.id)
    )
    expect(hash.get('source')).toBe(CHECKIN_SOURCE)
    const [zoom, lat, lng] = (hash.get('map') ?? '').split('/').map(Number)
    expect(zoom).toBeGreaterThan(0)
    expectNearTask(lat, lng)
  }).toPass({ timeout: 30_000 })
})

test('Edit in JOSM asks JOSM to load the task area with the changeset comment', async ({
  mapper,
  josmCommands: commands,
  editorTask,
}) => {
  const { page } = mapper
  const env = await runtimeEnv(page)
  await startMapping(page, editorTask.task.id)

  await expect(async () => {
    commands.length = 0
    await openEditorMenu(page)
    await menuItem(page, 'Edit in JOSM').first().click()
    await expect.poll(() => commands[0]?.pathname, { timeout: 5_000 }).toBe('/load_and_zoom')
    const [load] = commands
    expectBoundsAroundTask(load.searchParams)
    expect(load.searchParams.get('new_layer')).toBe('false')
    expect(load.searchParams.get('layer_name')).toBe(`MR Task ${editorTask.task.id}`)
    expect(load.searchParams.get('changeset_comment')).toBe(
      expectedComment(env, editorTask.challenge.id, editorTask.task.id)
    )
    expect(load.searchParams.get('changeset_source')).toBe(CHECKIN_SOURCE)
    expect(load.searchParams.get('select')).toBe(`node${OSM_NODE_ID}`)
  }).toPass({ timeout: 40_000 })
  await expect(page.getByText('Task sent to JOSM. Check your JOSM editor.').first()).toBeVisible()
})

test('the chosen default editor is saved and opened by the main editor button', async ({
  mapper,
  editorTask,
}) => {
  const { page } = mapper
  const env = await runtimeEnv(page)
  await startMapping(page, editorTask.task.id)

  await openEditorMenu(page)
  await menuItem(page, 'Edit in Rapid').nth(1).click()
  await expect(page.getByText('Default editor updated')).toBeVisible({ timeout: 15_000 })

  await page.reload()
  const primary = page.getByRole('button', { name: 'Edit in Rapid', exact: true })
  await expect(primary).toBeVisible({ timeout: 20_000 })
  const popup = page.waitForEvent('popup')
  await primary.click()
  expect((await popup).url().split('#')[0]).toBe(env.rapidEditorUrl)
})
