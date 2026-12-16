import { expect, runtimeEnv, test } from './helpers/editor'
import { startMapping } from './helpers/task'

test('the chosen default editor is saved and opened by the main editor button', async ({
  mapper,
  editorTask,
}) => {
  const { page } = mapper
  const env = await runtimeEnv(page)
  await startMapping(page, editorTask.task.id)

  await page.getByRole('button', { name: 'Open in another editor, or change the default' }).click()
  await page.getByRole('menuitem').filter({ hasText: 'Edit in Rapid' }).nth(1).click()
  await expect(page.getByText('Default editor updated')).toBeVisible({ timeout: 15_000 })

  await page.reload()
  const primary = page.getByRole('button', { name: 'Edit in Rapid', exact: true })
  await expect(primary).toBeVisible({ timeout: 20_000 })
  const popup = page.waitForEvent('popup')
  await primary.click()
  expect((await popup).url().split('#')[0]).toBe(env.rapidEditorUrl)
})
