import type { Page } from '@playwright/test'
import { challengeTasks } from './fixtures'
import { patchChallengeV3, readChallengeV3 } from './helpers/challenge'
import {
  chooseFile,
  featureCollection,
  runQuery,
  type Spring,
  setTaskStatus,
  stubOverpass,
} from './helpers/challengeSources'
import { expect, taskRow, test } from './helpers/misc'

const FIXED = 1

const ORIGINAL: Spring[] = [
  { id: 'node/201', name: 'Mill pond', coordinates: [-95.4541, 37.6861] },
  { id: 'node/202', name: 'Cedar pond', coordinates: [-95.4532, 37.6872] },
  { id: 'node/203', name: 'Hollow pond', coordinates: [-95.4553, 37.6853] },
]

// Mill pond moves, Cedar pond is unchanged, Hollow pond is gone and Willow pond is new.
const UPDATED: Spring[] = [
  { id: 'node/201', name: 'Mill pond', coordinates: [-95.4511, 37.6811] },
  ORIGINAL[1],
  { id: 'node/204', name: 'Willow pond', coordinates: [-95.4564, 37.6864] },
]

async function uploadFile(page: Page, challengeId: number, springs: Spring[]) {
  await page.goto(`/manage/challenge/${challengeId}/tasks`)
  await expect(page.getByRole('heading', { name: 'Update tasks' })).toBeVisible({
    timeout: 15_000,
  })
  await chooseFile(page, 'ponds.geojson', featureCollection(springs))
  await page.getByRole('button', { name: 'Update tasks' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challengeId}$`), {
    timeout: 30_000,
  })
}

test('uploading a new file updates matched tasks, adds and closes the rest, and keeps completed ones', async ({
  page,
  request,
  challenge,
}) => {
  await uploadFile(page, challenge.id, ORIGINAL)
  await expect(page.getByText(/Tasks uploaded: 3 created/)).toBeVisible()

  const cedar = (await challengeTasks(request, challenge.id)).find((t) => t.name === 'node/202')
  if (!cedar) throw new Error('The Cedar pond task was not created')
  await setTaskStatus(request, cedar.id, FIXED)

  await uploadFile(page, challenge.id, UPDATED)
  await expect(
    page.getByText(/1 created, 1 updated, 1 unchanged, 0 reopened and 1 closed/)
  ).toBeVisible()
  await expect(taskRow(page, cedar.id)).toContainText('Fixed', { timeout: 20_000 })
})

test("an Overpass challenge's tasks page runs its query again and uploads the results", async ({
  page,
  request,
  challenge,
}) => {
  const query = '[out:json];node["natural"="water"](37.68,-95.46,37.69,-95.45);\nout geom;'
  await patchChallengeV3(request, challenge.id, {
    metadata: { 'maproulette.org/overpass_query': query },
  })
  await stubOverpass(page, ORIGINAL)

  await page.goto(`/manage/challenge/${challenge.id}/tasks`)
  await expect(page.getByRole('textbox', { name: 'Query' })).toHaveValue(query, { timeout: 15_000 })
  await runQuery(page, query, 3)
  await page.getByRole('button', { name: 'Update tasks' }).click()

  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challenge.id}$`), {
    timeout: 30_000,
  })
  await expect(page.getByText(/Tasks uploaded: 3 created/)).toBeVisible()
  expect((await challengeTasks(request, challenge.id)).map((t) => t.name).sort()).toEqual(
    ORIGINAL.map((pond) => pond.id)
  )
  expect((await readChallengeV3(request, challenge.id)).metadata).toMatchObject({
    'maproulette.org/overpass_query': query,
  })
})
