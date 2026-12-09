import type { APIRequestContext, Page } from '@playwright/test'
import type { Challenge } from '@/types/Challenge'
import type { Project } from '@/types/Project'
import { BACKEND_URL, expect, expectOk, test } from './fixtures'

const ROLE_ADMIN = 1
const ROLE_WRITE_ACCESS = 2
const TEAM_MANAGER = 2

const makeTeamManagerOfProject = async (
  request: APIRequestContext,
  memberRequest: APIRequestContext,
  { teamId, userId, projectId }: { teamId: number; userId: number; projectId: number }
) => {
  await expectOk(
    await request.post(
      `${BACKEND_URL}/api/v2/team/${teamId}/user/${userId}/invite/${TEAM_MANAGER}`
    ),
    'Inviting the user to the team as a manager'
  )
  await expectOk(
    await memberRequest.put(`/api/v2/team/${teamId}/invite/accept`),
    'Accepting the invite'
  )
  await expectOk(
    await request.put(`${BACKEND_URL}/api/v2/project/${projectId}`, {
      data: { ownerTeamId: teamId },
    }),
    'Giving the project to the team'
  )
}

const expectForbidden = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.getByText('403 - Forbidden')).toBeVisible({ timeout: 20_000 })
}

test('someone with no role on a challenge is refused every one of its management pages', async ({
  reviewerPage,
  challenge,
}) => {
  for (const suffix of ['', '/edit', '/tasks', '/prioritization']) {
    await expectForbidden(reviewerPage, `/manage/challenge/${challenge.id}${suffix}`)
    await expect(reviewerPage.getByText('Challenge Editor')).toBeHidden()
  }
})

test('someone with no role on a project is refused every one of its management pages', async ({
  reviewerPage,
  project,
}) => {
  for (const suffix of ['', '/edit', '/challenges/bulk-edit']) {
    await expectForbidden(reviewerPage, `/manage/project/${project.id}${suffix}`)
    await expect(reviewerPage.getByRole('button', { name: 'Delete project' })).toBeHidden()
  }
})

test('the server refuses challenge and project updates from someone with no role on them', async ({
  request,
  reviewerRequest,
  project,
  challenge,
}) => {
  const challengeUpdate = await reviewerRequest.put(`/api/v2/challenge/${challenge.id}`, {
    data: { name: 'e2e-hijacked-challenge' },
  })
  expect(challengeUpdate.status()).toBe(403)

  const projectUpdate = await reviewerRequest.put(`/api/v2/project/${project.id}`, {
    data: { displayName: 'e2e-hijacked-project' },
  })
  expect(projectUpdate.status()).toBe(403)

  const storedChallenge = (await (
    await request.get(`${BACKEND_URL}/api/v2/challenge/${challenge.id}`)
  ).json()) as Challenge
  expect(storedChallenge.name).toBe(challenge.name)

  const storedProject = (await (
    await request.get(`${BACKEND_URL}/api/v2/project/${project.id}`)
  ).json()) as Project
  expect(storedProject.displayName).not.toBe('e2e-hijacked-project')
})

test('the public project page hides Manage from someone who cannot manage the project', async ({
  page,
  reviewerPage,
  project,
}) => {
  await reviewerPage.goto(`/project/${project.id}`)
  await expect(reviewerPage.getByRole('heading', { name: project.name })).toBeVisible({
    timeout: 20_000,
  })
  await expect(reviewerPage.getByRole('link', { name: 'Manage' })).toHaveCount(0)

  await page.goto(`/project/${project.id}`)
  await expect(page.getByRole('link', { name: 'Manage' })).toBeVisible({ timeout: 20_000 })
})

test('someone given write access on a challenge can open its editor', async ({
  request,
  reviewer,
  reviewerPage,
  challenge,
}) => {
  await expectOk(
    await request.post(
      `${BACKEND_URL}/api/v2/challenge/${challenge.id}/user/${reviewer.id}/${ROLE_WRITE_ACCESS}`
    ),
    'Granting write access on the challenge'
  )

  await reviewerPage.goto(`/manage/challenge/${challenge.id}/edit`)
  await expect(reviewerPage.getByText('Challenge Editor')).toBeVisible({ timeout: 20_000 })
  await expect(reviewerPage.getByText('403 - Forbidden')).toBeHidden()
})

test('write access on a project opens its management page, but not its admin actions', async ({
  request,
  reviewer,
  reviewerPage,
  project,
}) => {
  await expectOk(
    await request.post(
      `${BACKEND_URL}/api/v2/user/${reviewer.id}/project/${project.id}/${ROLE_WRITE_ACCESS}`
    ),
    'Granting write access on the project'
  )

  await reviewerPage.goto(`/manage/project/${project.id}`)
  await expect(reviewerPage.getByRole('button', { name: 'Delete project' })).toBeDisabled({
    timeout: 20_000,
  })
  await expect(reviewerPage.getByRole('button', { name: 'Disable project' })).toBeDisabled()
  await expect(reviewerPage.getByRole('button', { name: 'Archive project' })).toBeEnabled()
  await expect(reviewerPage.getByText('403 - Forbidden')).toBeHidden()

  await reviewerPage.getByRole('button', { name: 'Managers and teams' }).click()
  await expect(reviewerPage.getByLabel('Add a manager')).toBeDisabled()
  await expect(reviewerPage.getByLabel('Add a team')).toBeDisabled()
})

test('admin access on a project enables its admin actions', async ({
  request,
  reviewer,
  reviewerPage,
  project,
}) => {
  await expectOk(
    await request.post(
      `${BACKEND_URL}/api/v2/user/${reviewer.id}/project/${project.id}/${ROLE_ADMIN}`
    ),
    'Granting admin on the project'
  )

  await reviewerPage.goto(`/manage/project/${project.id}`)
  await expect(reviewerPage.getByRole('button', { name: 'Delete project' })).toBeEnabled({
    timeout: 20_000,
  })
  await expect(reviewerPage.getByRole('button', { name: 'Disable project' })).toBeEnabled()
  await reviewerPage.getByRole('button', { name: 'Managers and teams' }).click()
  await expect(reviewerPage.getByLabel('Add a manager')).toBeEnabled()
})

test("a manager of the team that owns a project can open its challenges' editors", async ({
  request,
  reviewer,
  reviewerRequest,
  reviewerPage,
  project,
  challenge,
  team,
}) => {
  await makeTeamManagerOfProject(request, reviewerRequest, {
    teamId: team.id,
    userId: reviewer.id,
    projectId: project.id,
  })

  await reviewerPage.goto(`/manage/challenge/${challenge.id}/edit`)
  await expect(reviewerPage.getByText('Challenge Editor')).toBeVisible({ timeout: 20_000 })
  await expect(reviewerPage.getByText('403 - Forbidden')).toBeHidden()
})

test('a manager of the team that owns a project sees Manage on its saved challenges', async ({
  request,
  reviewer,
  reviewerRequest,
  reviewerPage,
  project,
  challenge,
  team,
}) => {
  await expectOk(
    await reviewerRequest.post(`/api/v2/user/${reviewer.id}/save/${challenge.id}`),
    'Saving the challenge'
  )
  await makeTeamManagerOfProject(request, reviewerRequest, {
    teamId: team.id,
    userId: reviewer.id,
    projectId: project.id,
  })

  await reviewerPage.goto('/dashboard')
  const card = reviewerPage
    .locator('.stretched-link-container')
    .filter({ has: reviewerPage.getByRole('heading', { name: challenge.name }) })
  await card.getByRole('button', { name: 'Open menu' }).click({ timeout: 20_000 })
  await expect(reviewerPage.getByRole('menuitem', { name: 'Manage challenge' })).toBeVisible()
})

test('creating a challenge is refused in a project the user cannot manage', async ({
  page,
  reviewerPage,
  project,
}) => {
  await expectForbidden(reviewerPage, `/manage/challenge/new?projectId=${project.id}`)
  await expect(reviewerPage.getByText('Step 1 of 3')).toBeHidden()

  await page.goto(`/manage/challenge/new?projectId=${project.id}`)
  await expect(page.getByText('Step 1 of 3')).toBeVisible({ timeout: 20_000 })
})
