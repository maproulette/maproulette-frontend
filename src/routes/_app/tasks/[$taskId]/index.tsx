import { createFileRoute, notFound } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import { z } from 'zod'
import { challengeV3Options } from '@/api/challenge'
import { taskOptions } from '@/api/task'
import { imageryStyleOptions } from '@/components/Map/imagery'
import { Task } from '@/components/Pages/TaskEditPage'
import { logger } from '@/lib/logger'
import { requireIds } from '@/lib/routeParams'

const taskSearchSchema = z.object({
  tab: z.enum(['task', 'features', 'data', 'comments']).optional(),
  claimTask: z.coerce.boolean().optional(),
})

export const Route = createFileRoute('/_app/tasks/$taskId/')({
  validateSearch: taskSearchSchema,
  staticData: { pageTitle: 'Task' },
  loader: async ({ params, context: { queryClient } }) => {
    requireIds(params)
    const { taskId } = params
    try {
      const task = await queryClient.ensureQueryData(taskOptions(Number(taskId)))
      const challenge = await queryClient.ensureQueryData(challengeV3Options(task.parent))
      await queryClient.ensureQueryData(imageryStyleOptions(challenge.imagery))
      return { task, challenge }
    } catch (error) {
      if (error instanceof HTTPError && error.response.status === 404) {
        logger.error('Task or challenge not found', { taskId, error })
        throw notFound()
      }
      throw error
    }
  },
  head: ({ loaderData }) => {
    const task = loaderData?.task

    return {
      meta: [
        {
          title: task?.name ? `Task: ${task.name}` : 'Loading task',
        },
      ],
    }
  },
  component: Task,
})
