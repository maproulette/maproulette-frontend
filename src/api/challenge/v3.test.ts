// @vitest-environment happy-dom
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import { stubFetch } from '@/test/stubFetch'
import { waitFor } from '@/test/waitFor'
import type { Bbox2D } from '@/types/Map'
import { exploreChallengesOptions, searchChallengesV3Options } from './v3'

afterEach(() => {
  vi.unstubAllGlobals()
})

const firstRequest = async (view: Bbox2D) => {
  const fetchMock = stubFetch(new Response('[]', { status: 200 }))
  const { result } = renderHook(
    () => useInfiniteQuery(exploreChallengesOptions({ view, sort: 'popular' })),
    { wrapper: queryClientWrapper() }
  )
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  const [request] = fetchMock.mock.calls[0]
  return new URL(request.url)
}

describe('exploreChallengesOptions', () => {
  it('asks for the challenges a mapper can start on, in the chosen order', async () => {
    const url = await firstRequest([-100, 30, -90, 40])
    expect(url.pathname).toMatch(/\/api\/v3\/challenges$/)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      visibility: 'public',
      archived: 'false',
      paused: 'false',
      complete: 'false',
      bbox: '-100,30,-90,40',
      sort: 'popular',
      limit: '48',
    })
  })

  it('leaves out the bbox for a view of the whole world', async () => {
    expect((await firstRequest([-180, -85, 180, 85])).searchParams.has('bbox')).toBe(false)
  })

  it('sends west > east for a view across the antimeridian', async () => {
    expect((await firstRequest([170, -20, -169.5, -10])).searchParams.get('bbox')).toBe(
      '170,-20,-169.5,-10'
    )
  })

  it('follows the Link header for the next page', async () => {
    const next = '/api/v3/challenges?cursor=abc&limit=48'
    const fetchMock = vi.fn(async (request: Request) =>
      request.url.includes('cursor=abc')
        ? new Response(JSON.stringify([{ id: 2 }]), { status: 200 })
        : new Response(JSON.stringify([{ id: 1 }]), {
            status: 200,
            headers: { Link: `<${next}>; rel="next"` },
          })
    )
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(
      () => useInfiniteQuery(exploreChallengesOptions({ view: [0, 0, 1, 1], sort: 'name' })),
      { wrapper: queryClientWrapper() }
    )
    await waitFor(() => expect(result.current.hasNextPage).toBe(true))
    await act(async () => {
      await result.current.fetchNextPage()
    })

    await waitFor(() =>
      expect(result.current.data?.pages.flatMap((page) => page.items)).toEqual([
        { id: 1 },
        { id: 2 },
      ])
    )
    expect(result.current.hasNextPage).toBe(false)
    expect((fetchMock.mock.calls[1][0] as Request).url).toContain('cursor=abc')
  })
})

describe('searchChallengesV3Options', () => {
  it('sends the trimmed query and the limit, and no sort', async () => {
    const fetchMock = stubFetch(new Response(JSON.stringify([{ id: 1 }]), { status: 200 }))
    const { result } = renderHook(
      () => useQuery(searchChallengesV3Options({ q: '  sidewalk gaps ', limit: 6 })),
      { wrapper: queryClientWrapper() }
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([{ id: 1 }])
    const url = new URL(fetchMock.mock.calls[0][0].url)
    expect(url.pathname).toMatch(/\/api\/v3\/challenges$/)
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'sidewalk gaps', limit: '6' })
  })

  it('skips the request for a blank query', () => {
    expect(searchChallengesV3Options({ q: '   ', limit: 6 }).enabled).toBe(false)
  })
})
