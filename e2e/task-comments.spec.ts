import { expect, test } from './fixtures'

test('a user can comment on a task and see it in the task activity feed', async ({
  page,
  task,
}) => {
  const commentText = `E2E comment ${Date.now()}`

  await page.goto(`/tasks/${task.id}`)

  await expect(page.getByText(`Task #${task.id}`).first()).toBeVisible({ timeout: 15_000 })

  const commentsTab = page.getByRole('tab', { name: /Comments \(0\)/ })
  await expect(commentsTab).toBeVisible({ timeout: 15_000 })
  await commentsTab.click()

  const commentBox = page.getByPlaceholder('Add a comment...')
  await commentBox.fill(commentText)
  await page.getByRole('button', { name: 'Send comment' }).click()

  await expect(page.getByText('Comment added')).toBeVisible({ timeout: 15_000 })

  await expect(page.getByText(commentText)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('tab', { name: /Comments \(1\)/ })).toBeVisible({ timeout: 15_000 })
})
