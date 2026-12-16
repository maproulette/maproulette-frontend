import type { Page } from '@playwright/test'
import { expect, test } from './helpers/misc'

const mentions = async (page: Page) => {
  await page.goto('/settings')
  await page.getByRole('tab', { name: 'Notifications' }).click({ timeout: 20_000 })
  return page.getByRole('combobox', { name: 'Mentions' })
}

test('ignoring mentions is saved to the notification subscriptions', async ({
  memberPage: page,
}) => {
  let select = await mentions(page)
  await expect(select).toHaveText('Notify in app', { timeout: 20_000 })

  await select.click()
  await page.getByRole('option', { name: 'Ignore', exact: true }).click()
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('User settings updated')).toBeVisible({ timeout: 15_000 })

  select = await mentions(page)
  await expect(select).toHaveText('Ignore', { timeout: 20_000 })
})
