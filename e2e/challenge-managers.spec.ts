import { expect, test } from './fixtures'

test('a user can be added as a manager and shows up with their role', async ({
  page,
  challenge,
  seededUser,
}) => {
  await page.goto(`/manage/challenge/${challenge.id}`)
  await page.getByRole('button', { name: 'Managers' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 15_000 })
  await expect(dialog.getByText('No managers yet.')).toBeVisible({ timeout: 15_000 })

  await dialog.getByLabel('Add a manager').fill(seededUser.name)
  await dialog.getByRole('button', { name: seededUser.name }).click()

  await expect(page.getByText(`${seededUser.name} can now manage this challenge`)).toBeVisible({
    timeout: 15_000,
  })
  await expect(dialog.getByText('No managers yet.')).toBeHidden()

  const row = dialog.locator('li').filter({ hasText: seededUser.name })
  await expect(row).toBeVisible()
  await expect(row.getByRole('combobox')).toContainText('Write')
})
