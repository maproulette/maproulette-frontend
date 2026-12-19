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

  it.each(['grid', 'list', 'grid-map'])('includes global challenges in %s view', (viewMode) => {
    mockSearch({ viewMode })

    const { result } = renderContext()

    expect(result.current.extendedFindParams.global).toBe(true)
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
    expect(result.current.extendedFindParams).not.toHaveProperty('difficulty')
    expect(result.current.extendedFindParams.global).toBe(true)
  })
})
