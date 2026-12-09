import { useInfiniteQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  type ChallengeV3,
  challengeListInfiniteOptions,
  useArchiveChallenge,
  useDeleteChallenge,
  usePauseChallenge,
  useUpdateChallenge,
} from '@/api/challenge'
import { useManageActionErrors } from '@/components/Pages/ManagementPages/shared/useManageActionErrors'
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

  deleteChallengeId: number | null
  setDeleteChallengeId: (id: number | null) => void
  confirmDeleteChallenge: () => void

  toggleChallengeEnabled: (challenge: ChallengeV3) => void
  togglePaused: (challenge: ChallengeV3) => void
  archiveChallenge: (challenge: ChallengeV3) => void
}

const ManageChallengesContext = createContext<ManageChallengesContextType | undefined>(undefined)

export const ManageChallengesProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuthContext()
  const filters = useSearch({ from: '/_app/manage/challenges' })
  const navigate = useNavigate({ from: '/manage/challenges' })
  const [deleteChallengeId, setDeleteChallengeId] = useState<number | null>(null)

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

  const deleteChallengeMutation = useDeleteChallenge()
  const archiveChallengeMutation = useArchiveChallenge()
  const pauseChallengeMutation = usePauseChallenge()
  const updateChallengeMutation = useUpdateChallenge()
  const actionErrors = useManageActionErrors()

  const confirmDeleteChallenge = useCallback(() => {
    if (deleteChallengeId == null) return
    deleteChallengeMutation.mutate(deleteChallengeId, {
      onSettled: () => setDeleteChallengeId(null),
      onError: actionErrors.challengeDelete,
    })
  }, [deleteChallengeId, deleteChallengeMutation, actionErrors])

  const toggleChallengeEnabled = useCallback(
    (challenge: ChallengeV3) =>
      updateChallengeMutation.mutate(
        {
          challengeId: challenge.id,
          updates: { enabled: challenge.visibility !== 'public' },
        },
        { onError: actionErrors.challengeSave }
      ),
    [updateChallengeMutation, actionErrors]
  )

  const archiveChallenge = useCallback(
    (challenge: ChallengeV3) =>
      archiveChallengeMutation.mutate(
        { challengeId: challenge.id, isArchived: !challenge.archived },
        { onError: actionErrors.challengeArchive }
      ),
    [archiveChallengeMutation, actionErrors]
  )

  const togglePaused = useCallback(
    (challenge: ChallengeV3) =>
      pauseChallengeMutation.mutate(
        { challengeId: challenge.id, paused: !challenge.paused },
        { onError: actionErrors.challengeSave }
      ),
    [pauseChallengeMutation, actionErrors]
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
      deleteChallengeId,
      setDeleteChallengeId,
      confirmDeleteChallenge,
      toggleChallengeEnabled,
      togglePaused,
      archiveChallenge,
    }),
    [
      challenges,
      isLoading,
      isFetching,
      hasNextPage,
      loadMore,
      filters,
      setFilters,
      deleteChallengeId,
      confirmDeleteChallenge,
      toggleChallengeEnabled,
      togglePaused,
      archiveChallenge,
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
