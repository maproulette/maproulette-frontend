import type { APIRequestContext, Page } from '@playwright/test'
import { BACKEND_URL, type TestUser } from './fixtures'
import { expect, test } from './helpers/misc'

const storedSubscriptions = async (request: APIRequestContext, user: TestUser) => {
  const response = await request.get(
    `${BACKEND_URL}/api/v2/user/${user.id}/notificationSubscriptions`
  )
  expect(response.ok()).toBe(true)
  return (await response.json()) as Record<string, number>
}

const pick = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

test('ignoring mentions is saved to the notification subscriptions', async ({
  member,
  memberPage: page,
  memberRequest,
}) => {
  await page.goto('/settings')
  await page.getByRole('tab', { name: 'Notifications' }).click({ timeout: 20_000 })
  await expect(page.getByRole('combobox', { name: 'Mentions' })).toHaveText('Notify in app', {
    timeout: 20_000,
  })

  await pick(page, 'Mentions', 'Ignore')
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('User settings updated')).toBeVisible({ timeout: 15_000 })

  expect((await storedSubscriptions(memberRequest, member)).mention).toBe(0)
})
