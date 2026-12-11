import { expect, giveChallengeToTeam, grantTeamProjectRole, test } from './fixtures'

test('a challenge given to a team shows up in its Challenges section', async ({
  page,
  request,
  team,
  challenge,
}) => {
  await giveChallengeToTeam(request, challenge.id, team.id)

  await page.goto(`/teams/${team.id}?section=challenges`)
  await expect(page.getByRole('link', { name: new RegExp(challenge.name) })).toBeVisible({
    timeout: 15_000,
  })
})

test('a project the team manages shows up in its Projects section', async ({
  page,
  request,
  team,
  project,
}) => {
  await grantTeamProjectRole(request, team.id, project.id)

  await page.goto(`/teams/${team.id}?section=projects`)
  await expect(page.getByRole('link', { name: new RegExp(project.name) })).toBeVisible({
    timeout: 15_000,
  })
})
