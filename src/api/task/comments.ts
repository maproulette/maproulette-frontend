import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/types/openApiV3Types'
import type { TaskGetResponse, TaskHistoryAction } from '@/types/Task'
import { apiRequest, apiV3Request } from '../client'
import { taskKeys } from './keys'

/** Fetches a task's comments (returned oldest first, first 100) */
export const taskCommentsOptions = (taskId: number) =>
  queryOptions({
    queryKey: ['task', 'comments', taskId],
    queryFn: () =>
      apiV3Request
        .get(`tasks/${taskId}/comments`, { searchParams: { limit: 100 } })
        .json<components['schemas']['Page_CommentDto']>(),
    enabled: !!taskId,
  })

export const taskHistoryOptions = (taskId: number) =>
  queryOptions({
    queryKey: taskKeys.history(taskId),
    queryFn: () => apiRequest.get(`api/v2/task/${taskId}/history`).json<TaskHistoryAction[]>(),
    enabled: !!taskId,
  })

export const useAddTaskComment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, commentText }: { taskId: number; commentText: string }) =>
      apiRequest
        .post(`api/v2/task/${taskId}/comment`, {
          json: { comment: commentText },
        })
        .json(),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['task', 'comments', variables.taskId] })
      queryClient.invalidateQueries({ queryKey: taskKeys.history(variables.taskId) })
      // Comments don't change task status or markers — only the activity feed
      // shows them, so invalidate just that one cache for the parent challenge.
      const task = queryClient.getQueryData<TaskGetResponse>(taskKeys.task(variables.taskId))
      if (task?.parent) {
        queryClient.invalidateQueries({ queryKey: ['challenge', 'activity', task.parent] })
      }
    },
  })
}

export const useAddTaskBundleComment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      bundleId,
      commentText,
    }: {
      bundleId: number
      primaryTaskId: number
      commentText: string
    }) =>
      apiRequest
        .post(`api/v2/taskBundle/${bundleId}/comment`, {
          json: { comment: commentText },
        })
        .text(),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['task', 'comments'] })
      queryClient.invalidateQueries({ queryKey: ['task', 'history'] })
      const task = queryClient.getQueryData<TaskGetResponse>(taskKeys.task(variables.primaryTaskId))
      if (task?.parent) {
        queryClient.invalidateQueries({ queryKey: ['challenge', 'activity', task.parent] })
      }
    },
  })
}
