import { expect, test } from './fixtures'

test('choosing a team instead of No team on the form gives the project to that team', async ({
  page,
  project,
  team,
}) => {
  const teamTile = page.getByRole('button', { name: new RegExp(team.name) })

  await page.goto(`/manage/project/${project.id}/edit`)
  await expect(page.getByRole('heading', { name: 'Team' })).toBeVisible({ timeout: 15_000 })
  await teamTile.click()
  await expect(teamTile).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Update Project' }).click()
  await expect(page).toHaveURL(`/manage/project/${project.id}`, { timeout: 15_000 })

  await page.goto(`/manage/project/${project.id}/edit`)
  await expect(teamTile).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
})
