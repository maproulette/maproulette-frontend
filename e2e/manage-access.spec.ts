import { expect, test } from './fixtures'

test('someone with no role on a project or challenge is refused its management pages', async ({
  otherMapperPage,
  project,
  challenge,
}) => {
  for (const path of [
    `/manage/project/${project.id}`,
    `/manage/challenge/${challenge.id}`,
    `/manage/challenge/new?projectId=${project.id}`,
  ]) {
    await otherMapperPage.goto(path)
    await expect(otherMapperPage.getByText('403 - Forbidden')).toBeVisible({ timeout: 20_000 })
  }
})
