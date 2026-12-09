import {
  keepPreviousData,
  type QueryClient,
  queryOptions,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  Challenge,
  ChallengeActivityEntry,
  ChallengeGetResponse,
  ChallengeManager,
  ChallengeTaskMarkersResponse,
} from '@/types/Challenge'
import type { components } from '@/types/openApiV3Types'
import type { Task } from '@/types/Task'
import type { ManagingTeam } from '@/types/Team'
import { apiRequest, apiV3Request } from '../client'
import { projectKeys } from '../project'
import { taskKeys } from '../task/keys'
import { challengeKeys } from './keys'

/**
 * Surgically update a single task's entry in the cached `taskMarkers` list for
 * a challenge. Avoids refetching the whole marker set (which can hold thousands
 * of points) when only one task's status / lock / bundle changed. No-op if the
 * list isn't cached or the task isn't in it.
 */
export const patchChallengeTaskMarker = (
  queryClient: QueryClient,
  challengeId: number,
  taskId: number,
  patch: Partial<{
    status: number
    priority: number
    bundleId: number | null
    lockedBy: number | null
  }>
) => {
  if (!challengeId) return
  queryClient.setQueryData<ChallengeTaskMarkersResponse>(
    ['challenge', 'taskMarkers', challengeId],
    (old) => {
      if (!old?.markers) return old
      let changed = false
      const markers = old.markers.map((m) => {
        if (m.id !== taskId) return m
        changed = true
        return { ...m, ...patch }
      })
      return changed ? { ...old, markers } : old
    }
  )
}

/**
 * Query keys whose cached payload holds whole challenge records — a single
 * challenge, an array of them, or an infinite-query page set. Aggregate caches
 * (`stats`, `activity`, `tags`, `isFavorited`, ...) are deliberately excluded:
 * they carry `id` fields of their own and must not absorb challenge patches.
 */
const CHALLENGE_LIST_KEYS = new Set(['exploreInfinite', 'search'])

const holdsChallengeRecords = (queryKey: readonly unknown[]) => {
  if (queryKey[0] === 'project' && queryKey[1] === 'challenges') return true
  if (queryKey[0] !== 'challenge') return false
  if (queryKey.length === 2 && typeof queryKey[1] === 'number') return true
  return typeof queryKey[1] === 'string' && CHALLENGE_LIST_KEYS.has(queryKey[1])
}

/**
 * Invalidate the per-challenge aggregate caches that depend on task counts
 * (stats, activity, completionMetrics on challenge). Call only when a task's
 * status actually changed — lock/unlock and comment-only events leave counts
 * untouched and shouldn't pay the refetch cost.
 */
export const invalidateChallengeAggregates = (queryClient: QueryClient, challengeId: number) => {
  if (!challengeId) return
  void queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
  void queryClient.invalidateQueries({ queryKey: ['challenge', 'stats', challengeId] })
  void queryClient.invalidateQueries({ queryKey: ['challenge', 'activity', challengeId] })
  void queryClient.invalidateQueries({
    predicate: ({ queryKey }) => holdsChallengeRecords(queryKey) && typeof queryKey[1] !== 'number',
    refetchType: 'none',
  })
}

const fetchChallengeTagsBatch = (challengeIds: number[]) =>
  apiRequest
    .get('api/v2/challenges/tags/batch', {
      searchParams: { challengeIds: challengeIds.join(',') },
    })
    .json<Record<string, Array<{ id: number; name: string }>>>()

export const invalidateChallengeListings = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: projectKeys.challenges })
  void queryClient.invalidateQueries({ queryKey: challengeKeys.list })
  void queryClient.invalidateQueries({ queryKey: ['challenge', 'exploreInfinite'] })
  void queryClient.invalidateQueries({ queryKey: ['challenge', 'tags'] })
}

type ChallengeTags = Array<{ id: number; name: string }>

const tagsKey = (challengeId: number) => ['challenge', 'tags', challengeId] as const

export const challengeOptions = (challengeId: number) =>
  queryOptions({
    queryKey: ['challenge', challengeId],
    queryFn: () => apiRequest.get(`api/v2/challenge/${challengeId}`).json<ChallengeGetResponse>(),
    enabled: !!challengeId,
  })

/**
 * The users granted a role on this challenge itself, as opposed to those who
 * reach it through the parent project or the team that owns it.
 */
export const challengeManagersOptions = (challengeId: number | undefined) =>
  queryOptions({
    queryKey: ['challenge', challengeId, 'managers'],
    queryFn: () =>
      apiRequest.get(`api/v2/challenge/${challengeId}/managers`).json<ChallengeManager[]>(),
    enabled: !!challengeId,
  })

/**
 * The teams granted a role on this challenge itself. Does not include the
 * team that owns it, which manages it by ownership rather than by grant.
 */
export const challengeTeamManagersOptions = (challengeId: number | undefined) =>
  queryOptions({
    queryKey: ['challenge', challengeId, 'teamManagers'],
    queryFn: async () => {
      const teams = await apiRequest
        .get(`api/v2/teams/challengeManagers/${challengeId}`)
        .json<ManagingTeam[]>()
      return teams.map(({ team, grants }) => ({ team, roles: grants.map((g) => g.role) }))
    },
    enabled: !!challengeId,
  })

/**
 * Tags for many challenges in a single request instead of one request per
 * challenge id. Reuses and backfills the per-challenge cache entries.
 */
export const challengeTagsBatchOptions = (queryClient: QueryClient, challengeIds: number[]) =>
  queryOptions({
    queryKey: ['challenge', 'tags', 'batch', [...challengeIds].sort((a, b) => a - b)],
    queryFn: async () => {
      const result = new Map<number, ChallengeTags>()
      const missingIds: number[] = []

      for (const id of challengeIds) {
        const cached = queryClient.getQueryData<ChallengeTags>(tagsKey(id))
        if (cached) {
          result.set(id, cached)
        } else {
          missingIds.push(id)
        }
      }

      if (missingIds.length === 0) {
        return result
      }

      const fetched = await fetchChallengeTagsBatch(missingIds)

      for (const id of missingIds) {
        const tags = fetched[String(id)] ?? []
        queryClient.setQueryData(tagsKey(id), tags)
        result.set(id, tags)
      }

      return result
    },
    staleTime: 5 * 60 * 1000,
    enabled: challengeIds.length > 0,
    // The id list changes whenever a challenge enters or leaves the view;
    // keep the last answer meanwhile so known challenges don't drop out.
    placeholderData: keepPreviousData,
  })

export const challengeActivityOptions = (challengeId: number) =>
  queryOptions({
    queryKey: ['challenge', 'activity', challengeId],
    queryFn: ({ signal }) =>
      apiRequest
        .get(`api/v2/data/challenge/${challengeId}/activity`, { signal })
        .json<ChallengeActivityEntry[]>(),
    enabled: !!challengeId,
  })

export const challengeTaskMarkersOptions = (challengeId: number) =>
  queryOptions({
    queryKey: ['challenge', 'taskMarkers', challengeId],
    queryFn: () =>
      apiRequest
        .get(`api/v2/challenge/${challengeId}/taskMarkers`)
        .json<ChallengeTaskMarkersResponse>(),
    enabled: !!challengeId,
  })

/** The challenge's next task by priority, as a list of at most one. */
export const fetchPrioritizedTasks = (challengeId: number) =>
  apiRequest
    .get(`api/v2/challenge/${challengeId}/tasks/prioritizedTasks`, { searchParams: { limit: 1 } })
    .json<Task[]>()

/**
 * Any task in the challenge, regardless of status, as a list of at most one.
 * Used to drop into read-only browsing when no startable tasks are left.
 */
export const fetchFirstTasks = (challengeId: number) =>
  apiRequest
    .get(`api/v2/challenge/${challengeId}/tasks`, { searchParams: { limit: 1, page: 0 } })
    .json<Task[]>()

export const fetchTasksNearby = (challengeId: number, taskId: number, limit = 5) =>
  apiRequest
    .get(`api/v2/challenge/${challengeId}/tasksNearby/${taskId}`, {
      searchParams: { excludeSelfLocked: 'true', limit: String(limit) },
    })
    .json<Task[]>()

export const tasksNearbyOptions = (challengeId: number, taskId: number, limit = 5) =>
  queryOptions({
    queryKey: ['challenge', 'tasksNearby', challengeId, { taskId, limit }],
    queryFn: () => fetchTasksNearby(challengeId, taskId, limit),
    enabled: !!challengeId && !!taskId,
  })

interface PriorityRules {
  defaultPriority: number
  highPriorityRule: string
  highPriorityBounds: string
  mediumPriorityRule: string
  mediumPriorityBounds: string
  lowPriorityRule: string
  lowPriorityBounds: string
}

/**
 * Dry-run priority recompute. Takes the same body as `useUpdatePriorities`
 * and returns the priority each task would receive, without writing. The
 * editor calls this (debounced) so the preview map and match counts match
 * what a subsequent save would actually persist — client-side `evaluatePriority`
 * can't evaluate rule-based tiers since the frontend doesn't load OSM tags.
 */
export const previewPrioritiesOptions = (challengeId: number, draft: PriorityRules | null) =>
  queryOptions({
    // Include the draft in the key so React Query dedupes identical drafts
    // and fetches anew when the user actually edits — no manual debounce
    // state plumbing needed on the caller side.
    queryKey: ['challenge', 'priorities', 'preview', challengeId, draft],
    queryFn: () =>
      apiRequest
        .post(`api/v2/challenge/${challengeId}/priorities/preview`, { json: draft ?? {} })
        .json<{
          priorities: Record<string, number>
          counts: { high: number; medium: number; low: number }
        }>(),
    enabled: Number.isFinite(challengeId) && challengeId > 0 && draft != null,
    // Keep the previous result rendered while a new preview is in flight,
    // so pins don't flicker to default between keystrokes.
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

/**
 * Set a team's role on a challenge, replacing whatever it held before. PUT
 * rather than POST, so changing a role doesn't leave the team holding two.
 */
export const useSetTeamChallengeRole = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      challengeId,
      teamId,
      role,
    }: {
      challengeId: number
      teamId: number
      role: number
    }) => apiRequest.put(`api/v2/team/${teamId}/challenge/${challengeId}/${role}`).text(),
    onSuccess: (_data, { challengeId }) =>
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, 'teamManagers'] }),
  })
}

export const useRemoveTeamFromChallenge = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ challengeId, teamId }: { challengeId: number; teamId: number }) =>
      apiRequest.delete(`api/v2/team/${teamId}/challenge/${challengeId}`).text(),
    onSuccess: (_data, { challengeId }) =>
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, 'teamManagers'] }),
  })
}

export const useSetChallengeUserRole = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      challengeId,
      userId,
      role,
    }: {
      challengeId: number
      userId: number
      role: number
    }) => apiRequest.post(`api/v2/challenge/${challengeId}/user/${userId}/${role}`).json(),
    onSuccess: (_data, { challengeId }) =>
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, 'managers'] }),
  })
}

export const useRemoveChallengeUser = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ challengeId, userId }: { challengeId: number; userId: number }) =>
      apiRequest.delete(`api/v2/challenge/${challengeId}/user/${userId}`).json(),
    onSuccess: (_data, { challengeId }) =>
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, 'managers'] }),
  })
}

export const useUpdatePriorities = () => {
  const queryClient = useQueryClient()
  return useMutation({
    // The body must always include every priority key, even when a tier's
    // rule or bounds have been cleared. Empty strings tell the backend
    // "unset this field"; omitting them makes the DAL fall back to the
    // cached value and persist stale config the user thought they deleted.
    mutationFn: ({ challengeId, priorities }: { challengeId: number; priorities: PriorityRules }) =>
      apiRequest
        .put(`api/v2/challenge/${challengeId}/priorities`, { json: priorities })
        .json<Challenge>(),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData<ChallengeGetResponse>(['challenge', updated.id], updated)
      // Backend re-evaluates every task's priority; force a refetch so the
      // map markers and any per-task views show the new tier values.
      void queryClient.invalidateQueries({
        queryKey: ['challenge', 'taskMarkers', variables.challengeId],
      })
      void queryClient.invalidateQueries({ queryKey: taskKeys.all })
    },
  })
}

const refreshChallenge = async (
  challengeId: number,
  queryClient: QueryClient,
  { includeTaskMarkers = true }: { includeTaskMarkers?: boolean } = {}
) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] }),
    ...(includeTaskMarkers
      ? [queryClient.invalidateQueries({ queryKey: ['challenge', 'taskMarkers', challengeId] })]
      : []),
    queryClient.invalidateQueries({ queryKey: ['challenge', 'stats', challengeId] }),
    queryClient.invalidateQueries({ queryKey: ['challenge', 'activity', challengeId] }),
  ])
}

export const useMoveChallenge = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ challengeId, toProjectId }: { challengeId: number; toProjectId: number }) =>
      apiRequest.post(`api/v2/challenge/${challengeId}/project/${toProjectId}`).json<void>(),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['challenge', variables.challengeId] })
      queryClient.invalidateQueries({ queryKey: projectKeys.challenges })
    },
  })
}

export type UploadSummary = components['schemas']['UploadSummary']

const uploadTasksKey = ['challenge', 'uploadTasks']

/** Replaces a challenge's tasks with an upload body from `taskUploadBody` or `encodeTasks`. */
export const useUploadTasks = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: uploadTasksKey,
    mutationFn: ({ challengeId, body }: { challengeId: number; body: Blob }) =>
      apiV3Request
        .put(`challenges/${challengeId}/tasks`, {
          body,
          headers: { 'content-type': 'application/x-ndjson', 'content-encoding': 'gzip' },
          timeout: false,
        })
        .json<UploadSummary>(),
    onSuccess: (_data, { challengeId }) => {
      void refreshChallenge(challengeId, queryClient)
      void queryClient.invalidateQueries({ queryKey: projectKeys.challenges })
    },
  })
}

/**
 * The error from the latest upload to a challenge, if it failed. Mutations
 * outlive the component that ran them, so the tasks page can show why an
 * upload made while creating the challenge failed.
 */
export const useLastUploadError = (challengeId: number): Error | null => {
  const states = useMutationState({
    filters: {
      mutationKey: uploadTasksKey,
      predicate: (m) =>
        (m.state.variables as { challengeId?: number } | undefined)?.challengeId === challengeId,
    },
    select: (m) => m.state,
  })
  const last = states.at(-1)
  return last?.status === 'error' ? last.error : null
}
