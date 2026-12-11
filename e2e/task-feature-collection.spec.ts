import type { APIRequestContext } from '@playwright/test'
import { createTask, expect, test, uniqueName } from './fixtures'

interface TestMap {
  project: (l: [number, number]) => { x: number; y: number }
  setCenter: (l: [number, number]) => void
}

const lineFeature = (coordinates: [number, number][], properties: Record<string, unknown>) => ({
  type: 'Feature',
  geometry: { type: 'LineString', coordinates },
  properties,
})

const createTaskWithGeometries = async (
  request: APIRequestContext,
  challengeId: number,
  features: unknown[]
): Promise<number> => {
  const task = await createTask(request, challengeId, {
    name: uniqueName('fc-task'),
    instruction: 'Check the route.',
    geometries: { type: 'FeatureCollection', features },
    priority: 0,
  })
  return task.id
}

test('every feature of a FeatureCollection task is listed', async ({
  page,
  request,
  challenge,
}) => {
  test.setTimeout(90_000)

  const taskId = await createTaskWithGeometries(request, challenge.id, [
    lineFeature(
      [
        [-95.46, 37.6866],
        [-95.452, 37.6866],
      ],
      { name: 'West to east leg', highway: 'residential', id: 'way/1' }
    ),
    lineFeature(
      [
        [-95.452, 37.6886],
        [-95.46, 37.6886],
      ],
      { name: 'East to west leg', highway: 'service', id: 'way/2' }
    ),
    lineFeature(
      [
        [-95.456, 37.6846],
        [-95.454, 37.6856],
      ],
      { name: 'Diagonal leg', surface: 'gravel', id: 'way/3' }
    ),
  ])

  await page.goto(`/tasks/${taskId}`)
  await page.getByRole('button', { name: 'Map this task' }).click()
  await expect(page.getByRole('button', { name: 'Fixed', exact: true })).toBeVisible({
    timeout: 20_000,
  })

  await expect(page.getByRole('tab', { name: 'Features (1)' })).toBeVisible({ timeout: 15_000 })

  await page.getByRole('tab', { name: 'Features' }).click()
  const taskDropdown = page.getByRole('button', { name: new RegExp(`Task #${taskId}`) })
  await expect(taskDropdown).toContainText('3 features', { timeout: 15_000 })

  await expect(page.locator('[aria-label="West to east leg"]')).toBeVisible()
  await expect(page.locator('[aria-label="East to west leg"]')).toBeVisible()
  await expect(page.locator('[aria-label="Diagonal leg"]')).toBeVisible()
})

test('tasks can be bundled by drawing on the map, and the bundle cleared', async ({
  page,
  request,
  challenge,
}) => {
  test.setTimeout(90_000)

  const primaryId = await createTaskWithGeometries(request, challenge.id, [
    lineFeature(
      [
        [-95.456, 37.6866],
        [-95.452, 37.6866],
      ],
      { name: 'primary leg' }
    ),
  ])
  await createTaskWithGeometries(request, challenge.id, [
    lineFeature(
      [
        [-95.452, 37.6876],
        [-95.456, 37.6876],
      ],
      { name: 'bundled leg' }
    ),
  ])
  const secondTaskCenter: [number, number] = [-95.454, 37.6876]

  await page.goto(`/tasks/${primaryId}`)
  await page.getByRole('button', { name: 'Map this task' }).click()
  await expect(page.getByRole('button', { name: 'Fixed', exact: true })).toBeVisible({
    timeout: 20_000,
  })

  await page.getByRole('button', { name: 'Work on multiple tasks' }).click()
  await page.getByRole('button', { name: 'Draw to add tasks' }).click()
  await expect(page.getByRole('button', { name: 'Drawing...' })).toBeVisible({ timeout: 10_000 })

  // Centre the second task's marker so
  // the lasso is drawn on exposed canvas rather than under a map control.
  const canvas = page.locator('canvas.maplibregl-canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Map canvas did not render')

  await page.evaluate((lngLat) => {
    const map = (window as unknown as { __e2eMap?: TestMap }).__e2eMap
    map?.setCenter(lngLat)
  }, secondTaskCenter)

  const centre = { x: box.width / 2, y: box.height / 2 }
  await expect
    .poll(
      async () => {
        const projected = await page.evaluate((lngLat) => {
          const map = (window as unknown as { __e2eMap?: TestMap }).__e2eMap
          return map ? map.project(lngLat) : null
        }, secondTaskCenter)
        if (!projected) return null
        return Math.hypot(projected.x - centre.x, projected.y - centre.y) < 2
      },
      { timeout: 10_000 }
    )
    .toBe(true)

  const markerX = box.x + centre.x
  const markerY = box.y + centre.y
  const r = 20
  const corners: [number, number][] = [
    [markerX - r, markerY - r],
    [markerX + r, markerY - r],
    [markerX + r, markerY + r],
    [markerX - r, markerY + r],
    [markerX - r, markerY - r],
  ]
  await page.mouse.move(corners[0][0], corners[0][1])
  await page.mouse.down()
  for (const [x, y] of corners.slice(1)) {
    await page.mouse.move(x, y, { steps: 8 })
  }
  await page.mouse.up()

  await expect(page.getByRole('button', { name: /Working on 2 tasks/ })).toBeVisible({
    timeout: 10_000,
  })

  // Every task in the bundle is listed in the Features tab, the bundled one
  // collapsed until its dropdown is opened. The tab counts them.
  await expect(page.getByRole('tab', { name: 'Features (2)' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('tab', { name: 'Features' }).click()
  await expect(page.getByText(/Bundled Tasks \(2\)/i)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: new RegExp(`Task #${primaryId}`) })).toContainText(
    'Primary'
  )
  await expect(page.locator('[aria-label="primary leg"]')).toBeVisible()

  const bundledDropdown = page
    .getByRole('button', { name: /Task #\d+/ })
    .filter({ hasNotText: 'Primary' })
    .first()
  await expect(page.locator('[aria-label="bundled leg"]')).not.toBeVisible()
  await bundledDropdown.click()
  await expect(page.locator('[aria-label="bundled leg"]')).toBeVisible({ timeout: 10_000 })

  await page.keyboard.press('Delete')
  await expect(page.getByRole('heading', { name: 'Clear Task Bundle?' })).toBeVisible({
    timeout: 10_000,
  })
  await page.getByRole('button', { name: 'Clear Bundle' }).click()
  await expect(page.getByRole('button', { name: 'Work on multiple tasks' })).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByRole('button', { name: /Working on 2 tasks/ })).toHaveCount(0)
})
