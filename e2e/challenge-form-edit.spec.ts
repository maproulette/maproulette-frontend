import {
  expect,
  expectSavedFields,
  fillChallengeFields,
  openEditForm,
  test,
} from './helpers/challenge'

test('editing every field saves each one', async ({ page, challenge }) => {
  const fields = {
    name: `${challenge.name} (edited)`,
    description: 'Edited description.',
    instructions: 'Edited instructions for {{name}}.',
    difficulty: 'Easy',
    changesetComment: 'Edited changeset',
    changesetSource: 'Mapillary',
    imagery: 'Esri World Imagery',
  }
  await openEditForm(page, challenge.id, challenge.name)
  await fillChallengeFields(page, fields)

  await page.getByRole('button', { name: 'Update Challenge' }).click()
  await expect(page).toHaveURL(new RegExp(`/manage/challenge/${challenge.id}$`), {
    timeout: 30_000,
  })
  await expect(page.getByRole('complementary')).toContainText(fields.description)

  await expectSavedFields(page, challenge.id, fields)
})
