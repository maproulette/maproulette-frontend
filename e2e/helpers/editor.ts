import type { APIRequestContext, BrowserContext, Page } from '@playwright/test'
import {
  createChallenge,
  createTask,
  runSql,
  type TaskFields,
  type TestChallenge,
  type TestTask,
} from '../fixtures'
import { test as base, expect } from './task'

export const OSM_NODE_ID = 123456

const TASK_PROPERTIES = {
  name: 'Spring & Well',
  ref: '42',
  '@id': `node/${OSM_NODE_ID}`,
}

const CHECKIN_COMMENT = 'Checked {{name}} (ref {{ref}}) #maproulette'
const CHECKIN_SOURCE = 'Bing; survey'

const EXTERNAL_HOSTS = [
  'https://www.openstreetmap.org/**',
  'https://rapideditor.org/**',
  'https://cdn.jsdelivr.net/**',
]

const JOSM_HOST = 'http://127.0.0.1:8111/'

export function createEditorChallenge(
  request: APIRequestContext,
  projectId: number,
  fields: Record<string, unknown> = {}
): Promise<TestChallenge> {
  return createChallenge(request, projectId, {
    checkinComment: CHECKIN_COMMENT,
    checkinSource: CHECKIN_SOURCE,
    ...fields,
  })
}

export function createEditorTask(
  request: APIRequestContext,
  challengeId: number,
  fields: TaskFields = {}
): Promise<TestTask> {
  return createTask(request, challengeId, { properties: TASK_PROPERTIES, priority: 0, ...fields })
}

export async function runtimeEnv(page: Page): Promise<{ rapidEditorUrl: string }> {
  const env = (await (await page.request.get('/env.json')).json()) as Record<string, string>
  return { rapidEditorUrl: env.VITE_RAPID_EDITOR_SERVER_URL || 'https://rapideditor.org/edit' }
}

async function stubExternalEditors(context: BrowserContext) {
  for (const host of EXTERNAL_HOSTS) {
    await context.route(host, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body></body></html>' })
    )
  }
}

async function recordJosmCommands(context: BrowserContext): Promise<URL[]> {
  const commands: URL[] = []
  await context.route(`${JOSM_HOST}**`, (route) => {
    commands.push(new URL(route.request().url()))
    return route.fulfill({
      status: 200,
      contentType: 'text/plain',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: 'OK\r\n',
    })
  })
  return commands
}

export interface EditorTask {
  challenge: TestChallenge
  task: TestTask
}

export const test = base.extend<{ editorTask: EditorTask; josmCommands: URL[] }>({
  mapper: async ({ mapper }, use) => {
    await stubExternalEditors(mapper.page.context())
    await use(mapper)
  },

  josmCommands: async ({ mapper }, use) => {
    await use(await recordJosmCommands(mapper.page.context()))
  },

  editorTask: async ({ request, project }, use) => {
    const challenge = await createEditorChallenge(request, project.id)
    // v2 can't set the imagery that the task page reads from v3
    runSql(`UPDATE challenges SET imagery = 'Bing' WHERE id = ${challenge.id}`)
    const task = await createEditorTask(request, challenge.id)
    await use({ challenge, task })
  },
})

export { expect }
