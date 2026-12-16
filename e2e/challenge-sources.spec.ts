import { expect, test, uniqueName } from './fixtures'
import {
  chooseFile,
  featureCollection,
  fillBasics,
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

test('a challenge made from a feature collection gets one task per feature, in the chosen project', async ({
  page,
  project,
}) => {
  await startCreate(page, project.id, 'GeoJSON')
  await chooseFile(page, 'springs.geojson', featureCollection(SPRINGS))
  await expect(page.getByText(/^3 features,/)).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByText('3 features from springs.geojson.')).toBeVisible()
  const name = uniqueName('e2e-file')
  await fillBasics(page, name)
  await submitAndReadId(page)

  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })

  await page.goto(`/manage/project/${project.id}`)
  await expect(page.getByText(name)).toBeVisible({ timeout: 20_000 })
})

test('a challenge made from an Overpass query gets a task per element', async ({
  page,
  project,
}) => {
  await stubOverpass(page, SPRINGS)
  await startCreate(page, project.id, 'Overpass')
  await runQuery(page, 'node["natural"="spring"](37.68,-95.46,37.69,-95.45);\nout geom;', 3)
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByText('3 tasks from your Overpass query.')).toBeVisible()
  await fillBasics(page, uniqueName('e2e-overpass'))
  await submitAndReadId(page)

  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })
})
