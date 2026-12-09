import { challengeTasks, expect, test, uniqueName } from './fixtures'
import { readChallengeV3 } from './helpers/challenge'
import {
  chooseFile,
  featureCollection,
  fillBasics,
  ndjson,
  runQuery,
  type Spring,
  startCreate,
  stubOverpass,
  submitAndReadId,
} from './helpers/challengeSources'

const SPRINGS: Spring[] = [
  { id: 'node/101', name: 'North spring', coordinates: [-95.4541, 37.6861] },
  { id: 'node/102', name: 'East spring', coordinates: [-95.4532, 37.6872] },
  { id: 'node/103', name: 'South spring', coordinates: [-95.4553, 37.6853] },
]

const taskKeys = async (request: Parameters<typeof challengeTasks>[0], challengeId: number) =>
  (await challengeTasks(request, challengeId)).map((task) => task.name).sort()

test('a challenge made from a feature collection gets one task per feature', async ({
  page,
  request,
  project,
}) => {
  await startCreate(page, project.id, 'GeoJSON')
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
  await chooseFile(page, 'springs.geojson', featureCollection(SPRINGS))
  await expect(page.getByText(/^3 features,/)).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByText('3 features from springs.geojson.')).toBeVisible()
  await fillBasics(page, uniqueName('e2e-file'))
  const id = await submitAndReadId(page)

  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })
  expect(await taskKeys(request, id)).toEqual(SPRINGS.map((spring) => spring.id))
})

test('a challenge made from a file with one feature per line gets one task per line', async ({
  page,
  request,
  project,
}) => {
  await startCreate(page, project.id, 'GeoJSON')
  await chooseFile(page, 'springs.ndjson', ndjson(SPRINGS))
  await page.getByRole('button', { name: 'Next' }).click()
  await fillBasics(page, uniqueName('e2e-ndjson'))
  const id = await submitAndReadId(page)

  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })
  expect(await taskKeys(request, id)).toEqual(SPRINGS.map((spring) => spring.id))
})

test('a challenge made from an Overpass query gets a task per element, and keeps the query', async ({
  page,
  request,
  project,
}) => {
  await stubOverpass(page, SPRINGS)
  await startCreate(page, project.id, 'Overpass')
  await runQuery(page, 'node["natural"="spring"](37.68,-95.46,37.69,-95.45);\nout geom;', 3)
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByText('3 tasks from your Overpass query.')).toBeVisible()
  await fillBasics(page, uniqueName('e2e-overpass'))
  const id = await submitAndReadId(page)

  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })
  expect(await taskKeys(request, id)).toEqual(SPRINGS.map((spring) => spring.id))
  expect((await readChallengeV3(request, id)).metadata['maproulette.org/overpass_query']).toContain(
    '"natural"="spring"'
  )
})

test('a query with a placeholder is saved as written, with the area it searched', async ({
  page,
  request,
  project,
}) => {
  const query = 'node["natural"="spring"]({{bbox}});\nout geom;'
  await stubOverpass(page, SPRINGS)
  await startCreate(page, project.id, 'Overpass')
  await runQuery(page, query, 3)
  await page.getByRole('button', { name: 'Next' }).click()
  await fillBasics(page, uniqueName('e2e-overpass-area'))
  const id = await submitAndReadId(page)

  const { metadata } = await readChallengeV3(request, id)
  expect(metadata['maproulette.org/overpass_query']).toBe(query)
  expect(JSON.parse(metadata['maproulette.org/overpass_area'])).toEqual({
    bbox: [expect.any(Number), expect.any(Number), expect.any(Number), expect.any(Number)],
  })
})

test('a file the upload refuses leaves the challenge empty, with the problems on its tasks page', async ({
  page,
  request,
  project,
}) => {
  const withoutIds = JSON.stringify({
    type: 'FeatureCollection',
    features: SPRINGS.map(({ name, coordinates }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates },
      properties: { name },
    })),
  })
  await startCreate(page, project.id, 'GeoJSON')
  await chooseFile(page, 'springs.geojson', withoutIds)
  await page.getByRole('button', { name: 'Next' }).click()
  await fillBasics(page, uniqueName('e2e-refused'))
  await page.getByRole('button', { name: 'Create Challenge' }).click()

  await expect(page).toHaveURL(/\/manage\/challenge\/\d+\/tasks$/, { timeout: 30_000 })
  await expect(page.getByText("The tasks couldn't be uploaded")).toBeVisible()
  await expect(page.getByText('Line 1').first()).toBeVisible()
  const id = Number(new URL(page.url()).pathname.split('/').at(-2))
  expect(await challengeTasks(request, id)).toEqual([])
})
