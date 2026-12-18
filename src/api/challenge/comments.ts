import { infiniteQueryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/types/openApiV3Types'
import { apiV3Request, getListPage } from '../client'

export type CommentV3 = components['schemas']['CommentDto']

/** Fetch a challenge's comments. If tasks == true then it also fetches task
 * comments on the challenges' tasks.
 */
export const challengeCommentsOptions = (challengeId: number, tasks: boolean) =>
  infiniteQueryOptions({
    queryKey: ['challenge', 'comments', challengeId, { tasks }],
    queryFn: ({ pageParam }) =>
      getListPage<CommentV3>(pageParam, `challenges/${challengeId}/comments`, {
        searchParams: { tasks },
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next,
    enabled: !!challengeId,
  })

export const useAddChallengeComment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ challengeId, comment }: { challengeId: number; comment: string }) =>
      apiV3Request
        .post(`challenges/${challengeId}/comments`, { json: { comment } })
        .json<CommentV3>(),
    onSuccess: (_data, { challengeId }) =>
      queryClient.invalidateQueries({ queryKey: ['challenge', 'comments', challengeId] }),
  })
}
