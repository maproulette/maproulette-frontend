import type { APIRequestContext, Page } from '@playwright/test'
import { challengeTasks } from './fixtures'
import { expect, taskRow, test } from './helpers/misc'

const storedTasks = async (request: APIRequestContext, challengeId: number) =>
  new Map((await challengeTasks(request, challengeId)).map((task) => [task.id, task]))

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
  request,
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

  const stored = await storedTasks(request, challenge.id)
  expect(stored.get(first.id)?.status).toBe(5)
  expect(stored.get(second.id)?.status).toBe(5)
  expect(stored.get(untouched.id)?.status).toBe(0)
})

test("a task's Edit button changes the status of that task alone", async ({
  page,
  request,
  challenge,
  taskSet,
}) => {
  const [edited, untouched] = taskSet
  await openChallengeTasks(
    page,
    challenge.id,
    taskSet.map((t) => t.id)
  )

  await page
    .getByRole('button', { name: `Change status of task ${edited.id}`, exact: true })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Change task status' })
  await expect(dialog.getByRole('combobox', { name: 'Status' })).toHaveText('Created')
  await pickStatus(page, 'Not an Issue')

  await expect(page.getByText('Updated 1 task')).toBeVisible({ timeout: 15_000 })
  await expect(taskRow(page, edited.id)).toContainText('Not an Issue', { timeout: 15_000 })
  await expect(taskRow(page, untouched.id)).toContainText('Created')

  const stored = await storedTasks(request, challenge.id)
  expect(stored.get(edited.id)?.status).toBe(2)
  expect(stored.get(untouched.id)?.status).toBe(0)
})

test('select all picks every visible task, and Clear selection drops it', async ({
  page,
  challenge,
  taskSet,
}) => {
  await openChallengeTasks(
    page,
    challenge.id,
    taskSet.map((t) => t.id)
  )

  const selectAll = page.getByRole('checkbox', { name: 'Select all visible tasks' })
  await selectAll.click()
  await expect(page.getByText('3 selected')).toBeVisible()
  for (const task of taskSet) {
    await expect(
      taskRow(page, task.id).getByRole('checkbox', { name: 'Deselect row for bulk actions' })
    ).toBeChecked()
  }

  await taskRow(page, taskSet[0].id)
    .getByRole('checkbox', { name: 'Deselect row for bulk actions' })
    .click()
  await expect(page.getByText('2 selected')).toBeVisible()
  await expect(selectAll).not.toBeChecked()

  await page.getByRole('button', { name: 'Clear selection' }).click()
  await expect(page.getByText('2 selected')).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Change status', exact: true })).not.toBeVisible()
})
