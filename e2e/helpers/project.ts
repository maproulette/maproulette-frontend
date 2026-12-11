import type { APIRequestContext } from '@playwright/test'
import type { Project } from '@/types/Project'
import { BACKEND_URL, expectOk } from '../fixtures'

export async function getProject(request: APIRequestContext, id: number) {
  const response = await expectOk(
    await request.get(`${BACKEND_URL}/api/v2/project/${id}`),
    'Get project'
  )
  return (await response.json()) as Project
}
