import { useInfiniteQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { type ChallengeV3, challengeListInfiniteOptions } from '@/api/challenge'
import {
  type PendingLifecycleAction,
  usePatchChallengeState,
} from '@/components/Pages/ManagementPages/shared/ChallengeLifecycle'
import { useAuthContext } from '@/contexts/AuthContext'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { type ManageChallengesSearch, toListParams } from './filters'

export interface ManageChallengesContextType {
  challenges: ChallengeV3[]
  isLoading: boolean
  isFetching: boolean
  hasNextPage: boolean
  loadMore: () => void

  filters: ManageChallengesSearch
  setFilters: (filters: Partial<ManageChallengesSearch>) => void

  pendingAction: PendingLifecycleAction | null
  setPendingAction: (pending: PendingLifecycleAction | null) => void
  togglePaused: (challenge: ChallengeV3) => void
}

const ManageChallengesContext = createContext<ManageChallengesContextType | undefined>(undefined)

export const ManageChallengesProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuthContext()
  const filters = useSearch({ from: '/_app/manage/challenges' })
  const navigate = useNavigate({ from: '/manage/challenges' })
  const [pendingAction, setPendingAction] = useState<PendingLifecycleAction | null>(null)

  const setFilters = useCallback(
    (next: Partial<ManageChallengesSearch>) =>
      void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true }),
    [navigate]
  )

  const debouncedQuery = useDebouncedValue(filters.q)
  const { data, isLoading, isFetching, hasNextPage, fetchNextPage } = useInfiniteQuery({
    ...challengeListInfiniteOptions(toListParams({ ...filters, q: debouncedQuery })),
    enabled: !!user,
    throwOnError: true,
  })
  const challenges = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data])

  const loadMore = useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])

  const patchState = usePatchChallengeState()
  const togglePaused = useCallback(
    (challenge: ChallengeV3) => patchState(challenge, { paused: !challenge.paused }),
    [patchState]
  )

  const value = useMemo<ManageChallengesContextType>(
    () => ({
      challenges,
      isLoading,
      isFetching,
      hasNextPage,
      loadMore,
      filters,
      setFilters,
      pendingAction,
      setPendingAction,
      togglePaused,
    }),
    [
      challenges,
      isLoading,
      isFetching,
      hasNextPage,
      loadMore,
      filters,
      setFilters,
      pendingAction,
      togglePaused,
    ]
  )

  return (
    <ManageChallengesContext.Provider value={value}>{children}</ManageChallengesContext.Provider>
  )
}

export const useManageChallengesContext = () => {
  const context = useContext(ManageChallengesContext)
  if (context === undefined) {
    throw new Error('useManageChallengesContext must be used within a ManageChallengesProvider')
  }
  return context
}
