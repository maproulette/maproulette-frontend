import type { APIRequestContext, Page } from '@playwright/test'
import { createChallenge, createTask, uniqueName } from './fixtures'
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

async function listedOrder(page: Page, names: string[]): Promise<string[]> {
  const rows = await page.getByRole('row').allTextContents()
  return rows.flatMap((row) => names.filter((name) => row.includes(name)))
}

test('the explore list re-sorts when another sort is picked', async ({
  mapper,
  request,
  project,
}) => {
  const tag = keyword('e2esort')
  const tags = [tag]
  const second = await createWithTask(request, project.id, tags, { name: `${tag}-b` })
  const first = await createWithTask(request, project.id, tags, { name: `${tag}-a` })

  const { page } = mapper
  await page.goto('/?viewMode=list')
  const sort = page.getByRole('combobox').filter({ hasText: 'Popular' })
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
