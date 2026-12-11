import type { Page } from '@playwright/test'
import { runSql, uniqueName } from './fixtures'
import { expect, readChallengeV3, test } from './helpers/challenge'
import {
  chooseFile,
  featureCollection,
  runQuery,
  type Spring,
  stubOverpass,
  submitAndReadId,
} from './helpers/challengeSources'

const OVERPASS_QUERY = '[out:json];node["amenity"="bench"](37.68,-95.46,37.69,-95.45);\nout geom;'

const BENCHES: Spring[] = [
  { id: 'node/301', name: 'Oak bench', coordinates: [-95.4541, 37.6861] },
  { id: 'node/302', name: 'Elm bench', coordinates: [-95.4532, 37.6872] },
]

async function cloneFromProjectPage(page: Page, projectId: number, challengeName: string) {
  await page.goto(`/manage/project/${projectId}`)
  await expect(page.getByText(challengeName)).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'List view' }).click()
  const row = page.getByRole('row', { name: challengeName })
  await row.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('menuitem', { name: 'Clone challenge' }).click()
  await expect(page.getByRole('heading', { name: 'Clone Challenge' })).toBeVisible({
    timeout: 15_000,
  })
}

test('cloning a challenge from its project creates a new challenge prefilled from the source', async ({
  page,
  request,
  project,
  challenge,
}) => {
  const source = await readChallengeV3(request, challenge.id)

  await cloneFromProjectPage(page, project.id, challenge.name)
  await expect(page.getByRole('radio', { name: /^A GeoJSON file/ })).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()
  await chooseFile(page, 'benches.geojson', featureCollection(BENCHES))
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByLabel('Description')).toHaveValue(source.description)
  await page.getByLabel('Name').fill(uniqueName('e2e-clone'))
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()
  const cloneId = await submitAndReadId(page)

  expect(cloneId).not.toBe(challenge.id)
  await expect(page.getByText('Showing 2 of 2 tasks')).toBeVisible({ timeout: 20_000 })
})

test("a clone of an Overpass challenge starts from the source's query, with a blank name", async ({
  page,
  project,
  challenge,
}) => {
  runSql(
    `UPDATE challenges SET metadata = jsonb_build_object('maproulette.org/overpass_query', '${OVERPASS_QUERY}') WHERE id = ${challenge.id}`
  )
  await stubOverpass(page, BENCHES)

  await cloneFromProjectPage(page, project.id, challenge.name)
  await expect(page.getByRole('radio', { name: /^An Overpass query/ })).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByRole('textbox', { name: 'Query' })).toHaveValue(OVERPASS_QUERY, {
    timeout: 15_000,
  })
  await runQuery(page, OVERPASS_QUERY, 2)
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByLabel('Name')).toHaveValue('')
})
