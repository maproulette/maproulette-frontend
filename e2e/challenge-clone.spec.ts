import type { Page } from '@playwright/test'
import { runSql, uniqueName } from './fixtures'
import { expect, readChallenge, readChallengeV3, test, updateChallenge } from './helpers/challenge'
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

test("a clone of an Overpass challenge starts from the source's query and settings, with a blank name", async ({
  page,
  request,
  project,
  challenge,
}) => {
  await updateChallenge(request, challenge.id, { difficulty: 3, checkinSource: 'Esri' })
  // v2 can't write the metadata that the clone reads from v3
  runSql(
    `UPDATE challenges SET metadata = jsonb_build_object('maproulette.org/overpass_query', '${OVERPASS_QUERY}') WHERE id = ${challenge.id}`
  )
  const source = await readChallengeV3(request, challenge.id)
  await stubOverpass(page, BENCHES)

  await cloneFromProjectPage(page, project.id, challenge.name)
  await expect(page).toHaveURL(new RegExp(`cloneFrom=${challenge.id}`))
  await expect(page.getByRole('radio', { name: /^An Overpass query/ })).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByRole('textbox', { name: 'Query' })).toHaveValue(OVERPASS_QUERY, {
    timeout: 15_000,
  })
  await runQuery(page, OVERPASS_QUERY, 2)
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByLabel('Name')).toHaveValue('')
  await expect(page.getByLabel('Description')).toHaveValue(source.description)
  await expect(page.getByLabel('Instructions')).toHaveValue(source.instruction)
  await expect(page.getByLabel('Changeset comment')).toHaveValue(source.changeset_comment)
  await expect(page.getByLabel('Changeset source')).toHaveValue('Esri')
  await expect(
    page.getByRole('checkbox', { name: /automated edits code of conduct/i })
  ).not.toBeChecked()
})

test('a clone copies the source settings into a new public challenge and leaves the source alone', async ({
  page,
  request,
  project,
  challenge,
}) => {
  await updateChallenge(request, challenge.id, {
    difficulty: 3,
    checkinComment: 'Benches checked #maproulette',
    checkinSource: 'Esri',
    enabled: false,
  })
  // v2 can't write the imagery that the clone reads from v3
  runSql(`UPDATE challenges SET imagery = 'Bing' WHERE id = ${challenge.id}`)
  const source = await readChallengeV3(request, challenge.id)

  await cloneFromProjectPage(page, project.id, challenge.name)
  await expect(page.getByRole('radio', { name: /^A GeoJSON file/ })).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()
  await chooseFile(page, 'benches.geojson', featureCollection(BENCHES))
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(page.getByLabel('Description')).toHaveValue(source.description)
  const cloneName = uniqueName('e2e-clone')
  await page.getByLabel('Name').fill(cloneName)
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()
  const cloneId = await submitAndReadId(page)

  expect(cloneId).not.toBe(challenge.id)
  await expect(page.getByText('Showing 2 of 2 tasks')).toBeVisible({ timeout: 20_000 })
  expect(await readChallengeV3(request, cloneId)).toMatchObject({
    name: cloneName,
    description: source.description,
    instruction: source.instruction,
    difficulty: 'expert',
    changeset_comment: 'Benches checked #maproulette',
    changeset_source: 'Esri',
    imagery: 'Bing',
    visibility: 'public',
  })
  expect((await readChallenge(request, cloneId)).parent).toBe(project.id)

  expect((await readChallengeV3(request, challenge.id)).name).toBe(challenge.name)
})
