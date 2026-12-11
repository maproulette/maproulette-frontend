import { expect, test } from './fixtures'

// Granting an individual user a role on a single challenge, which reaches
// where the parent project's grants do not.
//
// The person being granted a role is seeded straight into the database (see
// seedUser in fixtures.ts): the backend has no endpoint that creates users, so
// there would otherwise be nobody to grant to. They are only ever the target
// here, never the actor -- this harness cannot authenticate as them, so what a
// grant actually lets them *do* is covered in the backend's
// ChallengeServiceSpec rather than through the browser.

test('a user can be added as a manager and shows up with their role', async ({
  page,
  challenge,
  seededUser,
}) => {
  await page.goto(`/manage/challenge/${challenge.id}`)
  await page.getByRole('button', { name: 'Managers' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 15_000 })
  await expect(dialog.getByText('No managers yet.')).toBeVisible({ timeout: 15_000 })

  await dialog.getByLabel('Add a manager').fill(seededUser.name)
  await dialog.getByRole('button', { name: seededUser.name }).click()

  // The toast is portalled to the app root, so it is not inside the dialog.
  await expect(page.getByText(`${seededUser.name} can now manage this challenge`)).toBeVisible({
    timeout: 15_000,
  })
  await expect(dialog.getByText('No managers yet.')).toBeHidden()

  // The row is the real outcome: they are listed, with the role that was
  // chosen before they were added (Write is the panel's default).
  const row = dialog.locator('li').filter({ hasText: seededUser.name })
  await expect(row).toBeVisible()
  await expect(row.getByRole('combobox')).toContainText('Write')
})
