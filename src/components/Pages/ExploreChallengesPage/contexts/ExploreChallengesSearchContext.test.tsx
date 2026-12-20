// @vitest-environment happy-dom
import { useNavigate, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@/test/renderHook'
import {
  ExploreChallengesSearchContextProvider,
  useExploreChallengesSearchContext,
} from './ExploreChallengesSearchContext'

vi.mock('@tanstack/react-router', () => ({
  useNavigate: vi.fn(),
  useSearch: vi.fn(),
}))

type SearchShape = Record<string, unknown>

const mockSearch = (value: SearchShape) => {
  vi.mocked(useSearch).mockReturnValue(value as unknown as ReturnType<typeof useSearch>)
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <ExploreChallengesSearchContextProvider>{children}</ExploreChallengesSearchContextProvider>
)

const renderContext = () => renderHook(() => useExploreChallengesSearchContext(), { wrapper })

describe('ExploreChallengesSearchContext', () => {
  beforeEach(() => {
    vi.mocked(useNavigate).mockReturnValue(vi.fn() as unknown as ReturnType<typeof useNavigate>)
  })

  afterEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('sorts by popularity by default', () => {
    mockSearch({})

    const { result } = renderContext()

    expect(result.current.listParams.sort).toBe('popular')
  })

  it('lists the whole world outside the map view', () => {
    mockSearch({ viewMode: 'grid' })

    const { result } = renderContext()

    expect(result.current.listParams.view).toEqual([-180, -90, 180, 90])
  })

  it('loads filters stored before difficulty and global were dropped', () => {
    localStorage.setItem(
      'mr.explore.filters',
      JSON.stringify({ difficulty: 'Expert', global: false, sortBy: 'name', viewMode: 'list' })
    )
    mockSearch({})

    const { result } = renderContext()

    expect(result.current.sortBy).toBe('name')
    expect(result.current.viewMode).toBe('list')
  })

  it('falls back to popular for a retired stored sort, keeping the other filters', () => {
    localStorage.setItem(
      'mr.explore.filters',
      JSON.stringify({ sortBy: 'created', viewMode: 'list' })
    )
    mockSearch({})

    const { result } = renderContext()

    expect(result.current.sortBy).toBe('popular')
    expect(result.current.viewMode).toBe('list')
  })
})
