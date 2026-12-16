import { expect, SUPER_USER_NAME, test } from './fixtures'

test('the super-admin users page lists the signed-in super user', async ({ page }) => {
  await page.goto('/super-admin/users')
  await expect(page.getByRole('heading', { name: 'User Management' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByRole('row', { name: SUPER_USER_NAME })).toBeVisible({ timeout: 15_000 })
})
