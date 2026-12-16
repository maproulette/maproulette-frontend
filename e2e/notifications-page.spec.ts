import type { APIRequestContext } from '@playwright/test'
import { BACKEND_URL, type TestUser } from './fixtures'
import { expect, test } from './helpers/misc'

const mention = async (request: APIRequestContext, taskId: number, user: TestUser) => {
  const response = await request.post(`${BACKEND_URL}/api/v2/task/${taskId}/comment`, {
    data: { comment: `Could you check this, @${user.name}?` },
  })
  expect(response.ok()).toBe(true)
}

test('following a notification from the header opens the task and marks it read', async ({
  request,
  taskSet,
  member,
  memberPage: page,
}) => {
  await mention(request, taskSet[0].id, member)

  await page.goto('/dashboard')
  await page.getByRole('button', { name: /^Notifications for/ }).click()
  await page
    .getByRole('dialog', { name: 'Notifications' })
    .getByRole('link', { name: new RegExp(`mentioned you on task ${taskSet[0].id}`) })
    .click({ timeout: 20_000 })

  await expect(page).toHaveURL(new RegExp(`/tasks/${taskSet[0].id}`), { timeout: 15_000 })

  await page.goto('/notifications')
  await expect(page.getByRole('tab', { name: 'Unread (0)' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('tab', { name: 'All (1)' })).toBeVisible()
})

test('selected notifications can be marked read and deleted together', async ({
  request,
  taskSet,
  member,
  memberPage: page,
}) => {
  await mention(request, taskSet[0].id, member)
  await mention(request, taskSet[1].id, member)
  await mention(request, taskSet[2].id, member)

  await page.goto('/notifications')
  await expect(page.getByRole('tab', { name: 'Unread (3)' })).toBeVisible({ timeout: 20_000 })

  await page.getByRole('checkbox', { name: 'Select all notifications' }).click()
  await page.getByRole('button', { name: 'Mark as read', exact: true }).first().click()
  await expect(page.getByRole('tab', { name: 'Unread (0)' })).toBeVisible({ timeout: 15_000 })

  await page.getByRole('tab', { name: 'All (3)' }).click()
  await page
    .getByRole('listitem')
    .filter({ hasText: `task ${taskSet[0].id}` })
    .getByRole('checkbox', { name: 'Select notification' })
    .click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()

  await expect(page.getByRole('tab', { name: 'All (2)' })).toBeVisible({ timeout: 15_000 })

  await page.reload()
  await expect(page.getByRole('tab', { name: 'All (2)' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('tab', { name: 'Unread (0)' })).toBeVisible()
})
