import type { APIRequestContext, Page } from '@playwright/test'
import {
  BACKEND_URL,
  test as base,
  createTask,
  expect,
  newSessionRequest,
  expectOk as ok,
  pageAs,
  runSql,
  seedUser,
  type TestTask,
  type TestUser,
  uniqueName,
} from '../fixtures'

export { TASK_STATUS } from '@/lib/taskStatusProgressions'

export async function completeViaApi(request: APIRequestContext, taskId: number, status: number) {
  await ok(
    await request.get(`${BACKEND_URL}/api/v2/task/${taskId}/start`),
    `Locking task ${taskId}`
  )
  await ok(
    await request.put(`${BACKEND_URL}/api/v2/task/${taskId}/${status}`),
    `Setting task ${taskId} to ${status}`
  )
}

export async function startMapping(page: Page, taskId: number) {
  await page.goto(`/tasks/${taskId}`)
  await expect(page.getByText(`Task #${taskId}`).first()).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Map this task' }).click()
  await expect(page.getByText('Completion: Set Task Status')).toBeVisible({ timeout: 20_000 })
}

export async function dismissDialogs(page: Page) {
  await expect(async () => {
    if (
      await page
        .getByRole('dialog')
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      await page.keyboard.press('Escape')
    }
    await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 500 })
  }).toPass({ timeout: 30_000 })
}

export async function completeTask(
  page: Page,
  statusButton: string,
  { comment, toast }: { comment?: string; toast: string }
) {
  await page.getByRole('button', { name: statusButton, exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /^Complete Task #\d+$/ })
  await expect(dialog).toBeVisible({ timeout: 10_000 })
  if (comment) await dialog.getByLabel('Comment (Optional)').fill(comment)
  await dialog.getByRole('button', { name: 'Complete & Continue' }).click()
  await expect(page.getByText(`Task marked as ${toast}`)).toBeVisible({ timeout: 15_000 })
}

export interface Mapper {
  user: TestUser
  page: Page
  request: APIRequestContext
}

export const test = base.extend<{ extraTasks: TestTask[]; mapper: Mapper }>({
  mapper: async ({ browser, playwright }, use) => {
    const user = seedUser(
      uniqueName('e2e-task-mapper'),
      700_000_000 + Math.floor(Math.random() * 90_000_000)
    )
    const page = await pageAs(browser, user)
    const request = await newSessionRequest(playwright.request, user)

    await use({ user, page, request })

    await request.dispose()
    await page.context().close()
    try {
      runSql(
        `DELETE FROM locked WHERE user_id = ${user.id}; DELETE FROM users WHERE id = ${user.id};`
      )
    } catch (error) {
      console.warn(`Mapper ${user.id} teardown threw:`, error)
    }
  },

  extraTasks: async ({ request, challenge }, use) => {
    const coordinates: [number, number][] = [
      [-95.453772, 37.6876588],
      [-95.455772, 37.6856588],
      [-95.452772, 37.6856588],
    ]
    const tasks: TestTask[] = []
    for (const [index, point] of coordinates.entries()) {
      tasks.push(
        await createTask(request, challenge.id, {
          name: `e2e-extra-${index}-${Date.now()}`,
          coordinates: point,
          properties: { name: `Extra feature ${index}` },
          instruction: 'Fix this point.',
          priority: 0,
        })
      )
    }
    await use(tasks)
  },
})

export { expect }
