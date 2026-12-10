import type { Page } from '@playwright/test'
import { expect, runSql, test } from './fixtures'

const openSwitcher = async (page: Page) => {
  await page.getByRole('button', { name: 'Map style' }).click({ timeout: 20_000 })
  return page.getByRole('listbox', { name: 'Map styles' })
}

test('a layer picked from the imagery index is kept for the next map', async ({
  page,
  challenge,
}) => {
  await page.goto(`/challenge/${challenge.id}`)

  let list = await openSwitcher(page)
  await page.getByRole('combobox', { name: 'Search map styles' }).fill('esri world imagery')
  await list.getByRole('option', { name: 'Esri World Imagery', exact: true }).click()
  await expect(
    list.getByRole('option', { name: 'Esri World Imagery', exact: true })
  ).toHaveAttribute('aria-selected', 'true')

  await page.reload()
  list = await openSwitcher(page)
  await expect(
    list.getByRole('option', { name: 'Esri World Imagery', exact: true })
  ).toHaveAttribute('aria-selected', 'true', { timeout: 15_000 })
})

test("the task map offers the challenge's imagery without saving it as the mapper's pick", async ({
  page,
  challenge,
  task,
}) => {
  // v2 can't set the imagery that the task page reads from v3
  runSql(`UPDATE challenges SET imagery = 'Bing' WHERE id = ${challenge.id}`)
  await page.goto(`/tasks/${task.id}`)

  const list = await openSwitcher(page)
  const recommended = list.getByRole('option', { name: /recommended/ })
  await expect(recommended).toHaveAttribute('aria-selected', 'true')

  await list.getByRole('option', { name: 'OSM Bright' }).click()
  await recommended.click()
  await expect(recommended).toHaveAttribute('aria-selected', 'true')

  await page.goto(`/challenge/${challenge.id}`)
  const browseList = await openSwitcher(page)
  await expect(browseList.getByRole('option', { name: 'OSM Bright' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
})

test('a mapper can add a tile URL as their own layer and remove it again', async ({
  page,
  challenge,
}) => {
  await page.goto(`/challenge/${challenge.id}`)
  const list = await openSwitcher(page)

  await page.getByRole('button', { name: 'Add your own layer' }).click()
  await page.getByLabel('Name').fill('My tiles')
  await page.getByLabel('Tile URL').fill('http://tiles.example.org/{z}/{x}/{y}.png')
  await expect(page.getByRole('button', { name: 'Add layer' })).toBeDisabled()
  await page.getByLabel('Tile URL').fill('https://tiles.example.org/{z}/{x}/{y}.png')
  await page.getByRole('button', { name: 'Add layer' }).click()

  const mine = list.getByRole('option', { name: 'My tiles' })
  await mine.click()
  await expect(mine).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('button', { name: 'Remove My tiles' }).click()
  await expect(mine).not.toBeVisible()
})
