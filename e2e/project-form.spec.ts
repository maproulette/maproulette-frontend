import { deleteProject, expect, test } from './fixtures'

test('creating a project lands on its page', async ({ page, request }) => {
  const displayName = `E2E Form Project ${Date.now()}`

  await page.goto('/manage/project/new')
  await expect(page.getByRole('heading', { name: 'Create New Project' })).toBeVisible({
    timeout: 15_000,
  })
  await page.getByLabel('Project Name').fill(`e2e-form-project-${Date.now()}`)
  await page.getByLabel('Display Name').fill(displayName)

  await page.getByRole('button', { name: 'Create Project' }).click()
  await expect(page).toHaveURL(/\/manage\/project\/\d+$/, { timeout: 30_000 })

  const projectId = Number(new URL(page.url()).pathname.split('/').pop())
  try {
    await expect(page.getByRole('heading', { name: displayName }).first()).toBeVisible({
      timeout: 15_000,
    })
  } finally {
    await deleteProject(request, projectId)
  }
})

test('editing every field of a project is saved and shown again on reload', async ({
  page,
  project,
}) => {
  const name = `${project.name}-renamed`
  const displayName = `Renamed ${project.name}`
  const description = 'A description written by the edit-project E2E test.'

  await page.goto(`/manage/project/${project.id}/edit`)
  await expect(page.getByLabel('Project Name')).toHaveValue(project.name, { timeout: 15_000 })

  await page.getByLabel('Project Name').fill(name)
  await page.getByLabel('Display Name').fill(displayName)
  await page.getByLabel('Description').fill(description)
  await page.getByRole('switch', { name: 'Show in project search' }).click()
  await page.getByRole('switch', { name: 'Featured' }).click()

  await page.getByRole('button', { name: 'Update Project' }).click()
  await expect(page.getByText('Project updated successfully')).toBeVisible({ timeout: 15_000 })
  await expect(page).toHaveURL(new RegExp(`/manage/project/${project.id}$`), { timeout: 30_000 })

  await expect(page.getByRole('heading', { name: displayName }).first()).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByText(description)).toBeVisible()

  await page.goto(`/manage/project/${project.id}/edit`)
  await expect(page.getByLabel('Project Name')).toHaveValue(name, { timeout: 15_000 })
  await expect(page.getByLabel('Display Name')).toHaveValue(displayName)
  await expect(page.getByLabel('Description')).toHaveValue(description)
  await expect(page.getByRole('switch', { name: 'Show in project search' })).not.toBeChecked()
  await expect(page.getByRole('switch', { name: 'Featured' })).toBeChecked()
})
