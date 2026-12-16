import { createProject, deleteProject, expect, test } from './fixtures'

test('archiving a project flags it as archived on its manage and public pages', async ({
  page,
  project,
}) => {
  await page.goto(`/manage/project/${project.id}`)

  await page.getByRole('button', { name: 'Archive project' }).click()
  await expect(page.getByRole('button', { name: 'Unarchive project' })).toBeVisible({
    timeout: 15_000,
  })

  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: /^Archived$/ })).toBeVisible({
    timeout: 15_000,
  })

  await page.goto(`/project/${project.id}`)
  await expect(page.getByRole('heading', { name: project.name })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByText('Archived', { exact: true }).first()).toBeVisible()
})

test('deleting a project from its page schedules it for deletion', async ({ page, request }) => {
  const name = `e2e-delete-project-${Date.now()}`
  const { id } = await createProject(request, { name, description: 'To be deleted' })

  try {
    await page.goto(`/manage/project/${id}`)
    await page.getByRole('button', { name: 'Delete project' }).click()
    const deletion = page.waitForResponse(
      (response) =>
        response.request().method() === 'DELETE' &&
        new URL(response.url()).pathname === `/api/v2/project/${id}`
    )
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    expect((await deletion).ok()).toBe(true)
    await expect(page).toHaveURL('/manage/projects', { timeout: 30_000 })
  } finally {
    await deleteProject(request, id)
  }
})
