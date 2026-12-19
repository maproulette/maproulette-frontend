import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { ChallengeGetResponse, ExploreChallengesRequest } from '@/types/Challenge'
import { apiRequest, convertParamsToSearchParams } from '../client'

export const exploreChallengesInfiniteOptions = (params: ExploreChallengesRequest | undefined) => {
  const limit = params?.limit ?? 10
  return infiniteQueryOptions({
    queryKey: ['challenge', 'exploreInfinite', params ?? {}],
    queryFn: ({ pageParam }) =>
      apiRequest
        .get('api/v2/challenges/exploreChallenges', {
          searchParams: convertParamsToSearchParams({ ...params, offset: pageParam }),
        })
        .json<ChallengeGetResponse[]>(),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < limit ? undefined : allPages.length * limit,
    placeholderData: keepPreviousData,
  })
}

export const searchChallengesOptions = ({
  search = '',
  limit = 25,
}: {
  search?: string
  limit?: number
} = {}) =>
  queryOptions({
    queryKey: ['challenge', 'search', { search, limit }],
    queryFn: ({ signal }) =>
      apiRequest
        .get('api/v2/challenges/search', {
          searchParams: { search, limit, onlyEnabled: true },
          signal,
        })
        .json<ChallengeGetResponse[]>(),
    enabled: search.length > 0,
    placeholderData: keepPreviousData,
  })
