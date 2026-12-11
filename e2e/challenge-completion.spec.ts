import {
  completeTask,
  dismissDialogs,
  expect,
  startMapping,
  TASK_STATUS,
  test,
} from './helpers/task'

const PLAN = [
  { button: 'Fixed', toast: 'Fixed', status: TASK_STATUS.fixed },
  { button: 'Already Fixed', toast: 'Already Fixed', status: TASK_STATUS.alreadyFixed },
  { button: 'Not an Issue', toast: 'Not an Issue', status: TASK_STATUS.falsePositive },
  { button: "Can't Complete", toast: "Can't Complete", status: TASK_STATUS.tooHard },
]

test('working through every task of a challenge ends on the completed challenge page', async ({
  mapper,
  challenge,
  task,
  extraTasks,
}) => {
  test.setTimeout(180_000)
  const { page } = mapper
  const allIds = [task.id, ...extraTasks.map((t) => t.id)]
  const statusById = new Map<number, number>()

  await test.step('map every task in turn', async () => {
    await startMapping(page, task.id)
    for (const step of PLAN) {
      await expect(page.getByText('Completion: Set Task Status')).toBeVisible({ timeout: 20_000 })
      const currentId = Number(new URL(page.url()).pathname.split('/').pop())
      expect(allIds).toContain(currentId)
      expect(statusById.has(currentId)).toBe(false)
      await completeTask(page, step.button, {
        comment: `${step.button} via e2e`,
        toast: step.toast,
      })
      statusById.set(currentId, step.status)
      if (statusById.size < PLAN.length) {
        await expect(page).not.toHaveURL(new RegExp(`/tasks/${currentId}(\\b|$)`), {
          timeout: 20_000,
        })
      }
    }
    await expect(page.getByText('No more tasks available in this challenge')).toBeVisible({
      timeout: 20_000,
    })
    await expect(page).toHaveURL(new RegExp(`/challenge/${challenge.id}(#|$)`), {
      timeout: 20_000,
    })
  })

  // "can't complete" is a resolution, so the frontend counts all four as done
  await test.step('the challenge page shows all four tasks complete', async () => {
    await dismissDialogs(page)
    await page.goto(`/challenge/${challenge.id}`)
    await expect(page.getByText('100%').first()).toBeVisible({ timeout: 20_000 })
    await page.getByRole('button', { name: 'Details' }).click()
    await expect(page.getByText('4 of 4 tasks completed')).toBeVisible()
  })
})
