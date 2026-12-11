import type { APIRequestContext, Page } from '@playwright/test'
import { createChallenge, createTask, runSql, uniqueName } from './fixtures'
import { expect, test } from './helpers/task'

const keyword = (prefix: string) => uniqueName(prefix).replace(/-/g, '').toLowerCase()

async function createWithTask(
  request: APIRequestContext,
  projectId: number,
  tags: string[],
  fields: Record<string, unknown> = {}
) {
  const challenge = await createChallenge(request, projectId, { tags, ...fields })
  await createTask(request, challenge.id)
  return challenge
}

function listInExplore(challengeIds: number[]) {
  runSql(
    `UPDATE challenges c SET bounding = (SELECT ST_Expand(ST_Envelope(ST_Collect(location)), 0.001) FROM tasks WHERE parent_id = c.id) WHERE c.id IN (${challengeIds.join(',')})`
  )
}

async function listedOrder(page: Page, names: string[]): Promise<string[]> {
  const rows = await page.getByRole('row').allTextContents()
  return rows.flatMap((row) => names.filter((name) => row.includes(name)))
}

test('the explore list follows its URL filters and re-sorts when another sort is picked', async ({
  mapper,
  request,
  project,
}) => {
  // Narrowed with the Easy filter, since the explore page has no filter for a
  // unique tag, so keep other specs' explore-listed challenges off Easy.
  const tag = keyword('e2esort')
  const tags = [tag]
  const easy = { difficulty: 1 }
  const second = await createWithTask(request, project.id, tags, { ...easy, name: `${tag}-b` })
  const first = await createWithTask(request, project.id, tags, { ...easy, name: `${tag}-a` })
  listInExplore([second.id, first.id])

  const { page } = mapper
  await page.goto('/?viewMode=list&difficulty=Easy')
  const sort = page.getByRole('combobox').filter({ hasText: 'Recommended' })
  await expect(sort).toBeVisible({ timeout: 15_000 })
  const names = [first.name, second.name]
  await expect
    .poll(async () => (await listedOrder(page, names)).length, { timeout: 15_000 })
    .toBe(2)

  await sort.click()
  await page.getByRole('option', { name: 'Name', exact: true }).click()
  await expect
    .poll(() => listedOrder(page, names), { timeout: 15_000 })
    .toEqual([first.name, second.name])
})
