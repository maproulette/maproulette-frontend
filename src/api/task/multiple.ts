import { queryOptions } from '@tanstack/react-query'
import type { TaskGetResponse } from '@/types/Task'
import { apiRequest } from '../client'

export const tasksOptions = (taskIds: number[]) =>
  queryOptions({
    queryKey: ['task', 'batch', [...taskIds].sort((a, b) => a - b)],
    queryFn: () =>
      apiRequest
        .get('api/v2/tasks', {
          searchParams: {
            taskIds: taskIds.join(','),
            mapillary: 'false',
          },
        })
        .json<TaskGetResponse[]>(),
    enabled: taskIds.length > 0,
  })
