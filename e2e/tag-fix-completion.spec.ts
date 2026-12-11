import type { APIRequestContext, BrowserContext, Page } from '@playwright/test'
import {
  createChallenge,
  createTask,
  TAG_FIX_POINT as ELEMENT_POINT,
  TAG_FIX_ELEMENT_ID,
  uniqueName,
} from './fixtures'
import { expect, test } from './helpers/editor'
import { startMapping } from './helpers/task'

const elementXml = (tags: Record<string, string>) =>
  `<?xml version="1.0" encoding="UTF-8"?><osm version="0.6"><node id="2344998584" lat="${ELEMENT_POINT[1]}" lon="${ELEMENT_POINT[0]}" version="3">${Object.entries(
    tags
  )
    .map(([k, v]) => `<tag k="${k}" v="${v}"/>`)
    .join('')}</node></osm>`

async function stubOsmElement(context: BrowserContext, tags: Record<string, string>) {
  await context.route('https://api.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/xml', body: elementXml(tags) })
  )
}

async function createCooperativeTask(
  request: APIRequestContext,
  challengeId: number,
  cooperativeWork: Record<string, unknown>
) {
  const task = await createTask(request, challengeId, {
    name: uniqueName('e2e-cooperative'),
    coordinates: ELEMENT_POINT,
    properties: { '@id': TAG_FIX_ELEMENT_ID, amenity: 'cafe' },
    instruction: 'Review the proposed change.',
    priority: 0,
    cooperativeWork,
  })
  return task.id
}

const tagFixWork = {
  meta: { version: 2, type: 1 },
  operations: [
    {
      operationType: 'modifyElement',
      data: {
        id: TAG_FIX_ELEMENT_ID,
        operations: [
          { operation: 'setTags', data: { 'diet:vegetarian': 'yes', cuisine: 'bakery' } },
          { operation: 'unsetTags', data: ['fixme'] },
        ],
      },
    },
  ],
}

const suggestion = (page: Page) =>
  page.locator('section').filter({ hasText: 'Suggested tag changes' })

const change = (page: Page, key: string) =>
  suggestion(page)
    .getByRole('listitem')
    .filter({ has: page.getByText(key, { exact: true }) })

test("a tag fix is shown against the element's current tags in OpenStreetMap", async ({
  page,
  request,
  project,
}) => {
  const challenge = await createChallenge(request, project.id)
  const taskId = await createCooperativeTask(request, challenge.id, tagFixWork)
  await stubOsmElement(page.context(), {
    amenity: 'cafe',
    cuisine: 'coffee',
    fixme: 'check opening hours',
    'diet:vegetarian': 'no',
  })

  await page.goto(`/tasks/${taskId}`)
  await expect(suggestion(page)).toContainText(TAG_FIX_ELEMENT_ID, { timeout: 30_000 })
  await expect(change(page, 'diet:vegetarian')).toHaveText(/^change\s*diet:vegetarian\s*no\s*yes$/i)
})

test('working a tag-fix task opens the embedded iD on the element', async ({
  mapper,
  tagFixTask,
}) => {
  const { page } = mapper
  await stubOsmElement(page.context(), { amenity: 'cafe' })

  await startMapping(page, tagFixTask.id)
  const frame = page.locator('iframe[src^="/id-editor.html"]')
  await expect(frame).toBeAttached({ timeout: 20_000 })

  const src = new URL((await frame.getAttribute('src')) ?? '', 'http://localhost')
  const hash = new URLSearchParams(src.hash.slice(1))
  expect(hash.get('id')).toBe('n2344998584')
})
