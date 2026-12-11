import { expect, startMapping, test } from './helpers/task'

test.describe.configure({ timeout: 60_000 })

test('skipping the only open task brings it back', async ({ mapper, task }) => {
  const { page } = mapper
  await startMapping(page, task.id)

  await page.getByRole('button', { name: 'Skip this task' }).click()

  await expect(page.getByText('Completion: Set Task Status')).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(new RegExp(`/tasks/${task.id}(\\b|$)`))
  await expect(page.getByText('No more tasks available in this challenge')).toHaveCount(0)
})

test('leaving a task and coming back keeps the lock, and Unlock releases it', async ({
  mapper,
  task,
}) => {
  const { page } = mapper
  await startMapping(page, task.id)
  await page.goto('/dashboard')
  await page.goto(`/tasks/${task.id}`)

  await expect(page.getByText('Completion: Set Task Status')).toBeVisible({ timeout: 20_000 })

  await page.getByRole('button', { name: 'Unlock task' }).first().click()
  await expect(page.getByText('Task unlocked')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Map this task' })).toBeVisible()
})

test('another mapper is told who holds the lock and can only preview the task', async ({
  mapper,
  otherMapperPage,
  task,
}) => {
  await startMapping(mapper.page, task.id)

  await otherMapperPage.goto(`/tasks/${task.id}`)
  await otherMapperPage.getByRole('button', { name: 'Map this task' }).click()
  const dialog = otherMapperPage.getByRole('dialog', { name: 'Unable to Lock Task' })
  await expect(dialog).toContainText(`locked by user ${mapper.user.name}`, { timeout: 20_000 })

  await dialog.getByRole('button', { name: 'Request Unlock' }).click()
  await expect(dialog.getByText('Unlock requested')).toBeVisible({ timeout: 15_000 })

  await dialog.getByRole('button', { name: 'Preview Task' }).click()
  await expect(dialog).toBeHidden()
  await expect(otherMapperPage.getByText('Completion: Set Task Status')).toHaveCount(0)
})
