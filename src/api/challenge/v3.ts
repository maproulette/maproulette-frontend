import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { spansAllLongitudes } from '@/lib/bbox'
import type { Bbox2D } from '@/types/Map'
import type { components, paths } from '@/types/openApiV3Types'
import { apiV3Request, getListPage } from '../client'
import { challengeKeys } from './keys'
import { invalidateChallengeListings } from './single'

export type ChallengeV3 = components['schemas']['ChallengeDto']
export type ChallengePatch = components['schemas']['ChallengePatch']
export type NewChallenge = components['schemas']['NewChallenge']
export type ChallengeListParams = Omit<
  NonNullable<paths['/challenges']['get']['parameters']['query']>,
  'cursor'
>
export type ChallengeSort = components['schemas']['SortDto']

export const challengeListInfiniteOptions = (params: ChallengeListParams) =>
  infiniteQueryOptions({
    queryKey: [...challengeKeys.list, params],
    queryFn: ({ pageParam }) => {
      const searchParams = new URLSearchParams()
      for (const [key, value] of Object.entries(params)) {
        if (value != null) searchParams.set(key, String(value))
      }
      return getListPage<ChallengeV3>(pageParam, 'challenges', { searchParams })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next,
    placeholderData: keepPreviousData,
  })

const round = (degrees: number) => Math.round(degrees * 1e6) / 1e6

export const exploreChallengesOptions = ({ view, sort }: { view: Bbox2D; sort: ChallengeSort }) =>
  challengeListInfiniteOptions({
    visibility: 'public',
    archived: false,
    paused: false,
    complete: false,
    // drop the bbox parameter if the view covers the whole world
    // (this makes the request cheaper for the backend, and cacheable)
    bbox: spansAllLongitudes(view) ? undefined : view.map(round).join(','),
    sort,
    limit: 48,
  })

// first page only; no sort, since v3 rejects sort with q
export const searchChallengesV3Options = ({ q, limit }: { q: string; limit: number }) => {
  const query = q.trim()
  return queryOptions({
    queryKey: [...challengeKeys.list, 'search', { q: query, limit }],
    queryFn: async ({ signal }) => {
      const page = await getListPage<ChallengeV3>(null, 'challenges', {
        searchParams: { q: query, limit },
        signal,
      })
      return page.items
    },
    enabled: query.length > 0, // a blank q is a 422
    placeholderData: keepPreviousData,
  })
}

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
