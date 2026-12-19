import { describe, expect, it } from 'vitest'
import type { z } from 'zod'
import { Route } from './index.tsx'

type ChallengesSearch = {
  viewMode?: 'grid' | 'list' | 'grid-map'
  sortBy?: 'default' | 'popularity' | 'created' | 'oldest' | 'name' | 'difficulty'
  osm_type?: 'N' | 'W' | 'R'
  osm_id?: number
}

// The route's search schema is a local, unexported const, so it's reached the
// same way the router itself reaches it: off `Route.options`.
const schema = Route.options.validateSearch as z.ZodType<ChallengesSearch>

describe('explore challenges route search schema', () => {
  it('accepts an empty search', () => {
    const result = schema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('accepts a fully populated valid search', () => {
    const result = schema.safeParse({
      viewMode: 'list',
      sortBy: 'popularity',
      osm_type: 'W',
      osm_id: 42,
    })
    expect(result.success).toBe(true)
  })

  it('falls back to the catch default for an invalid viewMode', () => {
    const result = schema.safeParse({ viewMode: 'not-a-mode' })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.viewMode).toBe('grid-map')
    }
  })

  it('drops the retired difficulty and global params', () => {
    const result = schema.safeParse({ difficulty: 'Easy', global: false, viewMode: 'list' })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({ viewMode: 'list' })
    }
  })

  it('falls back to the catch default for an invalid sortBy', () => {
    const result = schema.safeParse({ sortBy: 'nonsense' })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.sortBy).toBe('default')
    }
  })

  it('falls back to the default sort for a retired sort order', () => {
    const result = schema.safeParse({ sortBy: 'tag_fix' })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.sortBy).toBe('default')
    }
  })

  it('rejects an invalid osm_type since it has no catch fallback', () => {
    const result = schema.safeParse({ osm_type: 'X' })
    expect(result.success).toBe(false)
  })

  it('rejects a non-numeric osm_id since it has no catch fallback', () => {
    const result = schema.safeParse({ osm_id: 'not-a-number' })
    expect(result.success).toBe(false)
  })
})
