import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { ChallengeGetResponse } from '@/types/Challenge'
import { apiRequest } from '../client'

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
