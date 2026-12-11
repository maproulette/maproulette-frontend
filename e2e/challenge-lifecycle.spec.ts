import type { Page } from '@playwright/test'
import { challengeExists, expect, readChallengeV3, test } from './helpers/challenge'

async function openRowMenu(page: Page, projectId: number, challengeName: string) {
  await page.goto(`/manage/project/${projectId}`)
  await expect(page.getByText(challengeName)).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'List view' }).click()
  const row = page.getByRole('row', { name: challengeName })
  await expect(row).toBeVisible({ timeout: 15_000 })
  await row.getByRole('button', { name: 'Open menu' }).click()
  return row
}

test('visibility and pausing save straight away and survive a reload', async ({
  page,
  request,
  challenge,
}) => {
  await page.goto(`/manage/challenge/${challenge.id}`)
  const publicItem = page.getByRole('radio', { name: 'Public' })
  const unlisted = page.getByRole('radio', { name: 'Unlisted' })
  await expect(publicItem).toBeChecked({ timeout: 15_000 })

  await unlisted.click()
  await expect
    .poll(async () => (await readChallengeV3(request, challenge.id)).visibility)
    .toBe('unlisted')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect.poll(async () => (await readChallengeV3(request, challenge.id)).paused).toBe(true)

  await page.reload()
  await expect(unlisted).toBeChecked({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
})

test('an unworked challenge can be deleted from its page, which returns to the list', async ({
  page,
  request,
  challenge,
}) => {
  await page.goto(`/manage/challenge/${challenge.id}`)
  await page.getByRole('button', { name: 'Delete', exact: true }).click({ timeout: 15_000 })
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()

  await expect(page).toHaveURL(/\/manage\/challenges/, { timeout: 15_000 })
  expect(await challengeExists(request, challenge.id)).toBe(false)
})

test('a challenge can be moved to another project', async ({
  page,
  project,
  otherProject,
  challenge,
}) => {
  await openRowMenu(page, project.id, challenge.name)
  await page.getByRole('menuitem', { name: 'Move challenge' }).click()

  const dialog = page.getByRole('dialog', { name: 'Move Challenge' })
  await expect(dialog).toContainText(`Choose a project to move "${challenge.name}" to.`)
  await dialog.getByPlaceholder('Search projects...').fill(otherProject.name)
  await dialog.getByRole('button', { name: otherProject.name, exact: true }).click()
  await expect(dialog).not.toBeVisible({ timeout: 15_000 })

  await page.goto(`/manage/project/${otherProject.id}`)
  await expect(page.getByText(challenge.name)).toBeVisible({ timeout: 20_000 })
})
