// @vitest-environment happy-dom
import { useQuery } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient, queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import { stubFetch } from '@/test/stubFetch'
import { waitFor } from '@/test/waitFor'
import {
  challengeTagsBatchOptions,
  invalidateChallengeAggregates,
  patchChallengeTaskMarker,
  previewPrioritiesOptions,
} from './single'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('patchChallengeTaskMarker', () => {
  it('does nothing when challengeId is falsy', () => {
    const queryClient = createTestQueryClient()
    const spy = vi.spyOn(queryClient, 'setQueryData')

    patchChallengeTaskMarker(queryClient, 0, 1, { status: 2 })

    expect(spy).not.toHaveBeenCalled()
  })

  it('leaves the cache untouched when nothing is cached for the challenge', () => {
    const queryClient = createTestQueryClient()

    patchChallengeTaskMarker(queryClient, 5, 1, { status: 2 })

    expect(queryClient.getQueryData(['challenge', 'taskMarkers', 5])).toBeUndefined()
  })

  it('leaves the cache untouched when the cached data has no markers', () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['challenge', 'taskMarkers', 5], { overlaps: [] })

    patchChallengeTaskMarker(queryClient, 5, 1, { status: 2 })

    expect(queryClient.getQueryData(['challenge', 'taskMarkers', 5])).toEqual({ overlaps: [] })
  })

  it('leaves the marker list untouched when the task id is not present', () => {
    const queryClient = createTestQueryClient()
    const initial = { markers: [{ id: 2, status: 0 }], overlaps: [] }
    queryClient.setQueryData(['challenge', 'taskMarkers', 5], initial)

    patchChallengeTaskMarker(queryClient, 5, 999, { status: 2 })

    expect(queryClient.getQueryData(['challenge', 'taskMarkers', 5])).toEqual(initial)
  })

  it('patches the matching marker in place', () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['challenge', 'taskMarkers', 5], {
      markers: [{ id: 1, status: 0, priority: 0, bundleId: null, lockedBy: null }],
      overlaps: [],
    })

    patchChallengeTaskMarker(queryClient, 5, 1, { status: 2, lockedBy: 42 })

    expect(queryClient.getQueryData(['challenge', 'taskMarkers', 5])).toEqual({
      markers: [{ id: 1, status: 2, priority: 0, bundleId: null, lockedBy: 42 }],
      overlaps: [],
    })
  })
})

describe('invalidateChallengeAggregates', () => {
  it('does nothing when challengeId is falsy', () => {
    const queryClient = createTestQueryClient()
    const spy = vi.spyOn(queryClient, 'invalidateQueries')

    invalidateChallengeAggregates(queryClient, 0)

    expect(spy).not.toHaveBeenCalled()
  })

  it('invalidates the challenge, stats, and activity caches', () => {
    const queryClient = createTestQueryClient()
    const spy = vi.spyOn(queryClient, 'invalidateQueries')

    invalidateChallengeAggregates(queryClient, 7)

    expect(spy).toHaveBeenCalledWith({ queryKey: ['challenge', 7] })
    expect(spy).toHaveBeenCalledWith({ queryKey: ['challenge', 'stats', 7] })
    expect(spy).toHaveBeenCalledWith({ queryKey: ['challenge', 'activity', 7] })
    expect(spy).toHaveBeenCalledTimes(4)
  })

  it('marks listing caches stale, leaving unrelated challenge caches alone', () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['challenge', 'exploreInfinite', {}, null], { pages: [[{ id: 7 }]] })
    queryClient.setQueryData(['project', 'challenges', 1], [{ id: 7 }])
    queryClient.setQueryData(['challenge', 99], { id: 99 })
    queryClient.setQueryData(['challenge', 'stats', 99], [])

    invalidateChallengeAggregates(queryClient, 7)

    const state = (key: unknown[]) => queryClient.getQueryState(key)
    expect(state(['challenge', 'exploreInfinite', {}, null])?.isInvalidated).toBe(true)
    expect(state(['project', 'challenges', 1])?.isInvalidated).toBe(true)
    expect(state(['challenge', 99])?.isInvalidated).toBe(false)
    expect(state(['challenge', 'stats', 99])?.isInvalidated).toBe(false)
  })
})

describe('getChallengeTagsBatch', () => {
  it('returns all tags from cache without fetching when every id is already cached', async () => {
    const fetchMock = stubFetch(new Response(JSON.stringify({}), { status: 200 }))
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['challenge', 'tags', 1], [{ id: 1, name: 'tag-a' }])
    queryClient.setQueryData(['challenge', 'tags', 2], [{ id: 2, name: 'tag-b' }])

    const { result } = renderHook(() => useQuery(challengeTagsBatchOptions(queryClient, [1, 2])), {
      wrapper: queryClientWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(
      new Map([
        [1, [{ id: 1, name: 'tag-a' }]],
        [2, [{ id: 2, name: 'tag-b' }]],
      ])
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fetches only the missing ids in a single request, merges with cache, and backfills the per-challenge cache', async () => {
    const fetchMock = stubFetch(
      new Response(JSON.stringify({ '2': [{ id: 9, name: 'tag-b' }] }), { status: 200 })
    )
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['challenge', 'tags', 1], [{ id: 1, name: 'tag-a' }])

    const { result } = renderHook(() => useQuery(challengeTagsBatchOptions(queryClient, [1, 2])), {
      wrapper: queryClientWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(
      new Map([
        [1, [{ id: 1, name: 'tag-a' }]],
        [2, [{ id: 9, name: 'tag-b' }]],
      ])
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [request] = fetchMock.mock.calls[0]
    const url = new URL((request as Request).url)
    expect(url.pathname).toBe('/api/v2/challenges/tags/batch')
    expect(url.searchParams.get('challengeIds')).toBe('2')
    expect(queryClient.getQueryData(['challenge', 'tags', 2])).toEqual([{ id: 9, name: 'tag-b' }])
  })

  it('defaults to an empty tag list and caches it when the response omits a requested id', async () => {
    stubFetch(new Response(JSON.stringify({}), { status: 200 }))
    const queryClient = createTestQueryClient()

    const { result } = renderHook(() => useQuery(challengeTagsBatchOptions(queryClient, [3])), {
      wrapper: queryClientWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(new Map([[3, []]]))
    expect(queryClient.getQueryData(['challenge', 'tags', 3])).toEqual([])
  })
})

describe('usePreviewPriorities', () => {
  it('falls back to an empty body when manually refetched with a null draft', async () => {
    const fetchMock = stubFetch(
      new Response(JSON.stringify({ priorities: {}, counts: { high: 0, medium: 0, low: 0 } }), {
        status: 200,
      })
    )

    const { result } = renderHook(() => useQuery(previewPrioritiesOptions(7, null)), {
      wrapper: queryClientWrapper(),
    })
    expect(result.current.fetchStatus).toBe('idle')

    result.current.refetch()

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    const [request] = fetchMock.mock.calls[0]
    const body = await request.clone().json()
    expect(body).toEqual({})
  })
})
