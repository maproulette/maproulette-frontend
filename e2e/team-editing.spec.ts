import { expect, test } from './fixtures'

test('a user can rename a team from its edit page', async ({ page, team }) => {
  const renamed = `${team.name}-renamed`

  await page.goto(`/teams/${team.id}/edit`)

  await expect(page.getByRole('heading', { name: 'Edit team' })).toBeVisible({ timeout: 15_000 })

  const nameField = page.getByLabel('Name', { exact: true })
  await expect(nameField).toHaveValue(team.name, { timeout: 15_000 })

  await nameField.fill(renamed)
  await page.getByRole('textbox', { name: 'Description' }).fill('Renamed by the teams E2E test.')

  const save = page.getByRole('button', { name: 'Save' })
  await expect(save).toBeEnabled()
  await save.click()

  await expect(page.getByText('Team updated')).toBeVisible({ timeout: 15_000 })
  await expect(page).toHaveURL(new RegExp(`/teams/${team.id}$`), { timeout: 15_000 })
  await expect(page.getByRole('heading', { name: renamed })).toBeVisible({ timeout: 15_000 })
})
