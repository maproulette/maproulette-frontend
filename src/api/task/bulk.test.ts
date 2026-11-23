// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import { waitFor } from '@/test/waitFor'
import { useBulkUpdateTaskStatus } from './bulk'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useBulkUpdateTaskStatus', () => {
  it('sets each task status with its own request', async () => {
    const fetchMock = vi.fn(async (_request: Request) => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useBulkUpdateTaskStatus(), {
      wrapper: queryClientWrapper(),
    })

    result.current.mutate({ taskIds: [1, 2], status: 0 })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const requests = fetchMock.mock.calls.map(([request]) => [
      request.method,
      new URL(request.url).pathname,
    ])
    expect(requests).toEqual([
      ['PUT', '/api/v2/task/1/0'],
      ['PUT', '/api/v2/task/2/0'],
    ])
  })

  it('fails when any request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (request: Request) =>
        request.url.endsWith('/2/3') ? new Response('', { status: 403 }) : new Response('')
      )
    )
    const { result } = renderHook(() => useBulkUpdateTaskStatus(), {
      wrapper: queryClientWrapper(),
    })

    result.current.mutate({ taskIds: [1, 2], status: 3 })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
