import type { Page } from '@playwright/test'
import { expect, taskRow, test } from './helpers/misc'

const selectRows = async (page: Page, ids: number[]) => {
  for (const id of ids) {
    await taskRow(page, id).getByRole('checkbox', { name: 'Select row for bulk actions' }).click()
  }
}

const openChallengeTasks = async (page: Page, challengeId: number, taskIds: number[]) => {
  await page.goto(`/manage/challenge/${challengeId}`)
  for (const id of taskIds) {
    await expect(taskRow(page, id)).toBeVisible({ timeout: 20_000 })
  }
}

const pickStatus = async (page: Page, status: string) => {
  await page.getByRole('dialog').getByRole('combobox', { name: 'Status' }).click()
  await page.getByRole('option', { name: status, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
}

test('selected tasks can be given a new status, leaving the rest alone', async ({
  page,
  challenge,
  taskSet,
}) => {
  const [first, second, untouched] = taskSet
  await openChallengeTasks(
    page,
    challenge.id,
    taskSet.map((t) => t.id)
  )

  await selectRows(page, [first.id, second.id])
  await expect(page.getByText('2 selected')).toBeVisible()

  await page.getByRole('button', { name: 'Change status', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Change the status of 2 tasks' })).toBeVisible()
  await pickStatus(page, 'Already Fixed')

  await expect(page.getByText('Updated 2 tasks')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('2 selected')).not.toBeVisible()

  await expect(taskRow(page, first.id)).toContainText('Already Fixed', { timeout: 15_000 })
  await expect(taskRow(page, second.id)).toContainText('Already Fixed')
  await expect(taskRow(page, untouched.id)).toContainText('Created')
})
