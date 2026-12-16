import type { Page } from '@playwright/test'
import { expect, grantTeamProjectRole, test } from './fixtures'

const openManagers = async (page: Page, projectId: number) => {
  await page.goto(`/manage/project/${projectId}`)
  await page.getByRole('button', { name: 'Managers and teams' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 15_000 })
  return dialog
}

test('a team can be found by name and attached to the project', async ({ page, project, team }) => {
  let dialog = await openManagers(page, project.id)
  await expect(dialog.getByText('No teams yet.')).toBeVisible({ timeout: 15_000 })

  await dialog.getByLabel('Add a team').fill(team.name)
  await dialog.getByRole('button', { name: team.name }).click()
  await expect(dialog.locator('li').filter({ hasText: team.name })).toBeVisible({
    timeout: 15_000,
  })

  dialog = await openManagers(page, project.id)
  await expect(dialog.locator('li').filter({ hasText: team.name })).toBeVisible({
    timeout: 15_000,
  })
})

test('an attached team can be detached again', async ({ page, project, team, request }) => {
  await grantTeamProjectRole(request, team.id, project.id)
  let dialog = await openManagers(page, project.id)

  const teamRow = dialog.locator('li').filter({ hasText: team.name })
  await expect(teamRow).toBeVisible({ timeout: 15_000 })
  await expect(teamRow.getByRole('combobox')).toHaveCount(0)

  await teamRow.getByRole('button', { name: `Remove ${team.name}` }).click()
  await expect(dialog.getByText('No teams yet.')).toBeVisible({ timeout: 15_000 })

  dialog = await openManagers(page, project.id)
  await expect(dialog.getByText('No teams yet.')).toBeVisible({ timeout: 15_000 })
})
