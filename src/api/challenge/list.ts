import { infiniteQueryOptions, keepPreviousData } from '@tanstack/react-query'
import type { components, paths } from '@/types/openApiV3Types'
import { apiV3Request } from '../client'

export type ChallengeV3 = components['schemas']['ChallengeDto']
type ChallengePage = components['schemas']['Page_ChallengeDto']
export type ChallengeListParams = Omit<
  NonNullable<paths['/challenges']['get']['parameters']['query']>,
  'cursor'
>

export const challengeListKey = ['challenge', 'list'] as const

export const challengeListInfiniteOptions = (params: ChallengeListParams) =>
  infiniteQueryOptions({
    queryKey: [...challengeListKey, params],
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
