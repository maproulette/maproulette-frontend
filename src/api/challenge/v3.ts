import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import type { components, paths } from '@/types/openApiV3Types'
import { apiV3Request } from '../client'
import { challengeKeys } from './keys'
import { invalidateChallengeListings } from './single'

export type ChallengeV3 = components['schemas']['ChallengeDto']
export type ChallengePatch = components['schemas']['ChallengePatch']
export type NewChallenge = components['schemas']['NewChallenge']
type ChallengePage = components['schemas']['Page_ChallengeDto']
export type ChallengeListParams = Omit<
  NonNullable<paths['/challenges']['get']['parameters']['query']>,
  'cursor'
>

export const challengeListInfiniteOptions = (params: ChallengeListParams) =>
  infiniteQueryOptions({
    queryKey: [...challengeKeys.list, params],
    queryFn: ({ pageParam }) => {
      const searchParams = new URLSearchParams()
      for (const [key, value] of Object.entries({ ...params, cursor: pageParam })) {
        if (value != null) searchParams.set(key, String(value))
      }
      return apiV3Request.get('challenges', { searchParams }).json<ChallengePage>()
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next_cursor,
    placeholderData: keepPreviousData,
  })

export const challengeV3Options = (challengeId: number) =>
  queryOptions({
    queryKey: challengeKeys.v3(challengeId),
    queryFn: () => apiV3Request.get(`challenges/${challengeId}`).json<ChallengeV3>(),
    enabled: !!challengeId,
  })

export const useCreateChallenge = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (challenge: NewChallenge) =>
      apiV3Request.post('challenges', { json: challenge }).json<ChallengeV3>(),
    onSuccess: (challenge) => {
      queryClient.setQueryData(challengeKeys.v3(challenge.id), challenge)
      invalidateChallengeListings(queryClient)
    },
  })
}

export const usePatchChallenge = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ challengeId, patch }: { challengeId: number; patch: ChallengePatch }) =>
      apiV3Request.patch(`challenges/${challengeId}`, { json: patch }).json<ChallengeV3>(),
    onSuccess: (challenge) => {
      queryClient.setQueryData(challengeKeys.v3(challenge.id), challenge)
      void queryClient.invalidateQueries({ queryKey: ['challenge', challenge.id], exact: true })
      invalidateChallengeListings(queryClient)
    },
  })
}

export const useDeleteChallenge = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (challengeId: number) => apiV3Request.delete(`challenges/${challengeId}`),
    onSuccess: (_, challengeId) => {
      queryClient.removeQueries({ queryKey: ['challenge', challengeId] })
      invalidateChallengeListings(queryClient)
    },
  })
}
