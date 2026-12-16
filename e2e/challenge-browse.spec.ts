import { expect, test } from './fixtures'

test('a user can start mapping a challenge from its challenge page', async ({
  page,
  challenge,
  task,
}) => {
  test.setTimeout(60_000)

  await page.goto(`/challenge/${challenge.id}`)

  await expect(page.getByRole('heading', { name: challenge.name })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('E2E test challenge')).toBeVisible({ timeout: 15_000 })

  await page.getByRole('button', { name: 'Start Challenge' }).click()

  await expect(page).toHaveURL(new RegExp(`/tasks/${task.id}`), { timeout: 30_000 })
  await expect(page.getByText(`Task #${task.id}`).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Fix this point.')).toBeVisible({ timeout: 15_000 })
})

test('a user can comment on a challenge from the comments modal', async ({ page, challenge }) => {
  const commentText = `E2E challenge comment ${Date.now()}`

  await page.goto(`/challenge/${challenge.id}`)

  await expect(page.getByRole('heading', { name: challenge.name })).toBeVisible({ timeout: 20_000 })

  await page.getByRole('button', { name: 'Comments', exact: true }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Challenge Comments' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(dialog.getByText('No comments', { exact: true })).toBeVisible()

  await dialog.getByPlaceholder('Add a comment...').fill(commentText)
  await dialog.getByRole('button', { name: 'Send' }).click()

  await expect(dialog.getByText(commentText)).toBeVisible({ timeout: 15_000 })
})
