import type { APIRequestContext, Page } from '@playwright/test'
import type { UserWhoamiResponse } from '@/types/User'
import { BACKEND_URL, type TestUser } from './fixtures'
import { expect, test } from './helpers/misc'

const storedSettings = async (request: APIRequestContext) => {
  const response = await request.get(`${BACKEND_URL}/api/v2/user/whoami`)
  expect(response.ok()).toBe(true)
  return ((await response.json()) as UserWhoamiResponse).settings
}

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

const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('User settings updated')).toBeVisible({ timeout: 15_000 })
}

test('the save button stays disabled until something changes', async ({ memberPage: page }) => {
  await page.goto('/settings')
  const submit = page.getByRole('button', { name: 'Save Changes' })
  await expect(submit).toBeDisabled({ timeout: 20_000 })

  const editor = page.getByRole('combobox', { name: 'Default Editor' })
  const original = (await editor.textContent())?.trim() ?? ''
  const other = original === 'Edit in JOSM' ? 'Edit in Rapid' : 'Edit in JOSM'

  await pick(page, 'Default Editor', other)
  await expect(submit).toBeEnabled()

  await pick(page, 'Default Editor', original)
  await expect(submit).toBeDisabled()
})

test('the default editor is saved and shown again after a reload', async ({
  memberPage: page,
  memberRequest,
}) => {
  await page.goto('/settings')
  await expect(page.getByRole('combobox', { name: 'Default Editor' })).toBeVisible({
    timeout: 20_000,
  })

  await pick(page, 'Default Editor', 'Edit in JOSM')
  await save(page)
  expect((await storedSettings(memberRequest)).defaultEditor).toBe(1)

  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Default Editor' })).toHaveText('Edit in JOSM', {
    timeout: 20_000,
  })
})

test('an invalid email is refused and a valid one is saved', async ({
  member,
  memberPage: page,
  memberRequest,
}) => {
  const email = `${member.name}@example.com`

  await page.goto('/settings')
  await page.getByRole('tab', { name: 'Notifications' }).click({ timeout: 20_000 })

  const emailField = page.getByLabel('Email')
  await emailField.fill('not-an-email')
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('User settings updated')).not.toBeVisible()
  expect(await emailField.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(
    true
  )
  expect((await storedSettings(memberRequest)).email ?? '').toBe('')

  await emailField.fill(email)
  await save(page)
  expect((await storedSettings(memberRequest)).email).toBe(email)

  await page.reload()
  await page.getByRole('tab', { name: 'Notifications' }).click({ timeout: 20_000 })
  await expect(page.getByLabel('Email')).toHaveValue(email)
})

test('ignoring mentions is saved and stops mention notifications arriving', async ({
  request,
  taskSet,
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
  await pick(page, 'Teams', 'Notify and email immediately')
  await save(page)

  const subscriptions = await storedSubscriptions(memberRequest, member)
  expect(subscriptions.mention).toBe(0)
  expect(subscriptions.team).toBe(2)
  expect(subscriptions.challengeCompleted).toBe(1)
  expect(subscriptions.reviewApproved).toBe(1)

  const comment = await request.post(`${BACKEND_URL}/api/v2/task/${taskSet[0].id}/comment`, {
    data: { comment: `Ping @${member.name}` },
  })
  expect(comment.ok()).toBe(true)

  const notifications = await memberRequest.get(
    `${BACKEND_URL}/api/v2/user/${member.id}/notifications`
  )
  expect(notifications.ok()).toBe(true)
  expect(await notifications.json()).toEqual([])

  await page.goto('/notifications')
  await expect(page.getByText('No unread notifications')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('tab', { name: 'Unread (0)' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'All (0)' })).toBeVisible()
})
