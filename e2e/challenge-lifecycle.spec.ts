import type { Page } from '@playwright/test'
import { challengeExists, expect, readChallenge, readChallengeV3, test } from './helpers/challenge'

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

  await publicItem.click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect
    .poll(async () => {
      const stored = await readChallengeV3(request, challenge.id)
      return [stored.visibility, stored.paused]
    })
    .toEqual(['public', false])
})

test('archiving from the challenges list asks first and is final', async ({
  page,
  request,
  challenge,
}) => {
  await page.goto(`/manage/challenges?q=${encodeURIComponent(challenge.name)}`)
  await page.getByRole('button', { name: 'Open menu' }).click({ timeout: 20_000 })
  await page.getByRole('menuitem', { name: 'Archive challenge' }).click()

  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText('It is permanent and cannot be undone.')
  await dialog.getByRole('button', { name: 'Archive' }).click()
  await expect.poll(async () => (await readChallengeV3(request, challenge.id)).archived).toBe(true)

  await page.goto(`/manage/challenge/${challenge.id}`)
  await expect(page.getByText('This challenge is archived.')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveCount(0)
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

test('moving a challenge to another project takes its tasks with it', async ({
  page,
  request,
  project,
  otherProject,
  challenge,
  task: _task,
}) => {
  await openRowMenu(page, project.id, challenge.name)
  await page.getByRole('menuitem', { name: 'Move challenge' }).click()

  const dialog = page.getByRole('dialog', { name: 'Move Challenge' })
  await expect(dialog).toContainText(`Choose a project to move "${challenge.name}" to.`)
  await dialog.getByPlaceholder('Search projects...').fill(otherProject.name)
  await dialog.getByRole('button', { name: otherProject.name, exact: true }).click()

  await expect
    .poll(async () => (await readChallenge(request, challenge.id)).parent)
    .toBe(otherProject.id)

  await page.goto(`/manage/project/${otherProject.id}`)
  await expect(page.getByText(challenge.name)).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'List view' }).click()
  const row = page.getByRole('row', { name: challenge.name })
  await expect(row.getByRole('cell').nth(1)).toHaveText(String(challenge.id))
  await expect(row.getByRole('cell').nth(3)).toHaveText('1')
})
