import type { Page } from '@playwright/test'
import { setTaskStatus as setStatus } from './helpers/challengeSources'
import { expect, taskRow, test } from './helpers/misc'

const filterBar = (page: Page) => page.getByRole('group', { name: 'Task filters' })

test('the status filter narrows the table and Clear brings every task back', async ({
  page,
  request,
  challenge,
  taskSet,
}) => {
  const [fixed, created, alsoCreated] = taskSet
  await setStatus(request, fixed.id, 1)

  await page.goto(`/manage/challenge/${challenge.id}`)
  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible({ timeout: 20_000 })
  await expect(taskRow(page, fixed.id)).toContainText('Fixed')

  await filterBar(page).getByRole('button', { name: 'Status' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'Created' }).click()
  await page.keyboard.press('Escape')

  await expect(page.getByText('Showing 1 of 3 tasks')).toBeVisible()
  await expect(taskRow(page, fixed.id)).toBeVisible()
  await expect(taskRow(page, created.id)).not.toBeVisible()
  await expect(taskRow(page, alsoCreated.id)).not.toBeVisible()

  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(page.getByText('Showing 3 of 3 tasks')).toBeVisible()
  await expect(taskRow(page, created.id)).toBeVisible()
})
