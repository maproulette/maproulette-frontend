import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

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
