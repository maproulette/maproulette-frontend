import { expect, test } from './fixtures'

test('a member can be invited to a team', async ({ page, team, seededUser }) => {
  await page.goto(`/teams/${team.id}`)
  await expect(page.getByRole('heading', { name: team.name })).toBeVisible({ timeout: 15_000 })

  await page.getByRole('button', { name: 'Invite' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 10_000 })
  await dialog.getByPlaceholder('Search OSM username').fill(seededUser.name)
  await dialog.getByRole('button', { name: seededUser.name }).click()

  await dialog.getByRole('combobox').click()
  await page.getByRole('option', { name: 'Manager', exact: true }).click()
  await dialog.getByRole('button', { name: 'Send invitation' }).click()

  await expect(page.getByText('Invitation sent')).toBeVisible({ timeout: 15_000 })
  const row = page.getByRole('row').filter({ hasText: seededUser.name })
  await expect(row).toContainText('Invited', { timeout: 15_000 })
})
