// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient, queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import { stubFetch } from '@/test/stubFetch'
import { waitFor } from '@/test/waitFor'
import type { TaskGetResponse } from '@/types/Task'
import { useAddTaskBundleComment, useAddTaskComment } from './comments'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useAddTaskComment', () => {
  it("refetches the task's comments and history, and the challenge's activity once the task is cached", async () => {
    stubFetch(new Response('{}', { status: 200 }))
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['task', 5], { id: 5, parent: 42 } as unknown as TaskGetResponse)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useAddTaskComment(), {
      wrapper: queryClientWrapper(queryClient),
    })
    result.current.mutate({ taskId: 5, commentText: 'second!' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['task', 'comments', 5] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['task', 'history', 5] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['challenge', 'activity', 42] })
  })
})

describe('useAddTaskComment actionId', () => {
  it('never sends an actionId, since the backend reads it as an action row id', async () => {
    const fetchMock = stubFetch(new Response('{}', { status: 200 }))

    const { result } = renderHook(() => useAddTaskComment(), {
      wrapper: queryClientWrapper(),
    })
    result.current.mutate({ taskId: 5, commentText: 'done' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const [request] = fetchMock.mock.calls[0]
    expect(new URL((request as Request).url).searchParams.has('actionId')).toBe(false)
  })
})

describe('useAddTaskBundleComment', () => {
  it('posts the comment to every task in the bundle without an actionId', async () => {
    const fetchMock = stubFetch(new Response('', { status: 200 }))

    const { result } = renderHook(() => useAddTaskBundleComment(), {
      wrapper: queryClientWrapper(),
    })
    result.current.mutate({ bundleId: 8, primaryTaskId: 5, commentText: 'done' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const [request] = fetchMock.mock.calls[0]
    const url = new URL((request as Request).url)
    expect((request as Request).method).toBe('POST')
    expect(url.pathname).toBe('/api/v2/taskBundle/8/comment')
    expect(url.searchParams.has('actionId')).toBe(false)
    expect(await (request as Request).clone().json()).toEqual({ comment: 'done' })
  })
})
