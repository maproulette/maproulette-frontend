import { chooseFile, featureCollection, type Spring } from './helpers/challengeSources'
import { expect, test } from './helpers/misc'

const PONDS: Spring[] = [
  { id: 'node/201', name: 'Mill pond', coordinates: [-95.4541, 37.6861] },
  { id: 'node/202', name: 'Cedar pond', coordinates: [-95.4532, 37.6872] },
  { id: 'node/203', name: 'Hollow pond', coordinates: [-95.4553, 37.6853] },
]

test("uploading a file on a challenge's tasks page adds its tasks", async ({ page, challenge }) => {
  await page.goto(`/manage/challenge/${challenge.id}/tasks`)
  await expect(page.getByRole('heading', { name: 'Update tasks' })).toBeVisible({
    timeout: 15_000,
  })
  await chooseFile(page, 'ponds.geojson', featureCollection(PONDS))
  await page.getByRole('button', { name: 'Update tasks' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challenge.id}$`), {
    timeout: 30_000,
  })
  await expect(page.getByText(/Tasks uploaded: 3 created/)).toBeVisible()
})
