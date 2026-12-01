import type { APIRequestContext, Page } from '@playwright/test'
import { BACKEND_URL, expect } from '../fixtures'

export interface Spring {
  id: string
  name: string
  coordinates: [number, number]
}

const toFeature = ({ id, name, coordinates }: Spring) => ({
  type: 'Feature',
  id,
  geometry: { type: 'Point', coordinates },
  properties: { name },
})

export const featureCollection = (springs: Spring[]) =>
  JSON.stringify({ type: 'FeatureCollection', features: springs.map(toFeature) })

export const ndjson = (springs: Spring[]) =>
  springs.map((spring) => JSON.stringify(toFeature(spring))).join('\n')

export async function stubOverpass(page: Page, springs: Spring[]) {
  await page.route('**/api/interpreter', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        version: 0.6,
        elements: springs.map(({ id, name, coordinates: [lon, lat] }) => ({
          type: 'node',
          id: Number(id.split('/')[1]),
          lat,
          lon,
          tags: { natural: 'spring', name },
        })),
      }),
    })
  )
}

export async function startCreate(page: Page, projectId: number, source: 'GeoJSON' | 'Overpass') {
  await page.goto(`/manage/challenge/new?projectId=${projectId}`)
  await expect(page.getByText('Step 1 of 3')).toBeVisible({ timeout: 15_000 })
  await page
    .getByRole('radio', { name: source === 'GeoJSON' ? /^A GeoJSON file/ : /^An Overpass query/ })
    .check()
  await page.getByRole('button', { name: 'Next' }).click()
}

export async function chooseFile(page: Page, name: string, body: string) {
  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: 'application/geo+json',
    buffer: Buffer.from(body),
  })
  await expect(page.getByText(/\d+ features?,/)).toBeVisible({ timeout: 15_000 })
}

export async function runQuery(page: Page, query: string, taskCount: number) {
  await page.getByRole('textbox', { name: 'Query' }).fill(query)
  await page.getByRole('button', { name: 'Run query' }).click()
  await expect(page.getByText(new RegExp(`${taskCount} tasks? from`))).toBeVisible({
    timeout: 15_000,
  })
}

export async function openDetailsStep(page: Page, projectId: number) {
  await startCreate(page, projectId, 'GeoJSON')
  await chooseFile(
    page,
    'spring.geojson',
    featureCollection([{ id: 'node/1', name: 'Spring', coordinates: [-95.4541, 37.6861] }])
  )
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Step 3 of 3')).toBeVisible()
}

export async function fillBasics(page: Page, name: string) {
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Description').fill('Springs that need checking.')
  await page.getByLabel('Instructions').fill('Check that {{name}} is still flowing.')
  await page.getByLabel('Changeset comment').fill('Checked {{name}}')
  await page.getByLabel('Changeset source').fill('Survey')
  await page.getByRole('checkbox', { name: /automated edits code of conduct/i }).check()
}

export async function submitAndReadId(page: Page): Promise<number> {
  await page.getByRole('button', { name: 'Create Challenge' }).click()
  await expect(page).toHaveURL(/\/manage\/challenge\/\d+$/, { timeout: 30_000 })
  return Number(new URL(page.url()).pathname.split('/').pop())
}

export async function setTaskStatus(
  request: APIRequestContext,
  taskId: number,
  status: number
): Promise<void> {
  const response = await request.put(`${BACKEND_URL}/api/v2/task/${taskId}/${status}`)
  expect(response.ok(), await response.text()).toBe(true)
}
