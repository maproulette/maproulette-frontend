import type { APIRequestContext, Page } from '@playwright/test'
import type { Challenge } from '@/types/Challenge'
import type { components as v3 } from '@/types/openApiV3Types'
import {
  API_V3_URL,
  BACKEND_URL,
  test as base,
  createProject,
  deleteProject,
  expect,
  type TestProject,
  uniqueName,
} from '../fixtures'

export async function readChallenge(request: APIRequestContext, id: number): Promise<Challenge> {
  const response = await request.get(`${BACKEND_URL}/api/v2/challenge/${id}`)
  expect(response.ok(), `GET challenge ${id} returned ${response.status()}`).toBe(true)
  return (await response.json()) as Challenge
}

export async function readChallengeV3(
  request: APIRequestContext,
  id: number
): Promise<v3['schemas']['ChallengeDto']> {
  const response = await request.get(`${API_V3_URL}/api/v3/challenges/${id}`)
  expect(response.ok(), `GET /challenges/${id} returned ${response.status()}`).toBe(true)
  return await response.json()
}

export async function patchChallengeV3(
  request: APIRequestContext,
  id: number,
  patch: v3['schemas']['ChallengePatch']
): Promise<void> {
  // v3 only takes cookie-authenticated writes from an allowed origin
  const response = await request.patch(`${API_V3_URL}/api/v3/challenges/${id}`, {
    headers: { Origin: API_V3_URL },
    data: patch,
  })
  expect(response.ok(), `PATCH /challenges/${id} returned ${response.status()}`).toBe(true)
}

export async function challengeExists(request: APIRequestContext, id: number): Promise<boolean> {
  const response = await request.get(`${BACKEND_URL}/api/v2/challenge/${id}`)
  if (response.status() === 404) return false
  const body = (await response.json()) as Challenge
  return body.deleted !== true
}

export async function updateChallenge(
  request: APIRequestContext,
  id: number,
  data: Record<string, unknown>
): Promise<void> {
  const response = await request.put(`${BACKEND_URL}/api/v2/challenge/${id}`, {
    headers: { 'Content-Type': 'application/json' },
    data,
  })
  if (!response.ok()) {
    throw new Error(`Failed to update challenge: ${response.status()} ${await response.text()}`)
  }
}

export async function pickOption(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label).click()
  await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click()
}

export const test = base.extend<{ otherProject: TestProject }>({
  otherProject: async ({ request }, use) => {
    const project = await createProject(request, { name: uniqueName('e2e-other-project') })
    await use(project)
    await deleteProject(request, project.id)
  },
})

export { expect }
