import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '../client'
import { taskKeys } from './keys'

const BATCH_SIZE = 10

export const useBulkUpdateTaskStatus = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskIds, status }: { taskIds: number[]; status: number }) => {
      for (let i = 0; i < taskIds.length; i += BATCH_SIZE) {
        await Promise.all(
          taskIds
            .slice(i, i + BATCH_SIZE)
            .map((taskId) => apiRequest.put(`api/v2/task/${taskId}/${status}`).text())
        )
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all })
      queryClient.invalidateQueries({ queryKey: ['challenge'] })
    },
  })
}
