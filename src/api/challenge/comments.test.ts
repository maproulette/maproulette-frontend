// @vitest-environment happy-dom
import { useInfiniteQuery } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import { stubFetch } from '@/test/stubFetch'
import { waitFor } from '@/test/waitFor'
import { challengeCommentsOptions } from './comments'

afterEach(() => {
  vi.unstubAllGlobals()
})

const page = (next: string | null) =>
  new Response('[]', {
    status: 200,
    headers: next ? { link: `<${next}>; rel="next"` } : {},
  })

describe('challengeCommentsOptions', () => {
  it('fetches task comments, and pages through them with the Link header', async () => {
    const fetchMock = stubFetch(page('/api/v3/challenges/3/comments?tasks=true&cursor=abc'))

    const { result } = renderHook(() => useInfiniteQuery(challengeCommentsOptions(3, true)), {
      wrapper: queryClientWrapper(),
    })
    await waitFor(() => expect(result.current.hasNextPage).toBe(true))

    fetchMock.mockResolvedValueOnce(page(null))
    await result.current.fetchNextPage()
    await waitFor(() => expect(result.current.hasNextPage).toBe(false))

    const urls = fetchMock.mock.calls.map(([request]) => new URL((request as Request).url))
    expect(urls[0].pathname).toBe('/api/v3/challenges/3/comments')
    expect(urls[0].searchParams.get('tasks')).toBe('true')
    expect(urls[0].searchParams.has('cursor')).toBe(false)
    expect(urls[1].pathname).toBe('/api/v3/challenges/3/comments')
    expect(urls[1].searchParams.get('cursor')).toBe('abc')
  })
})
