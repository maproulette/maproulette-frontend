import { describe, expect, it } from 'vitest'
import { countActiveFilters, manageChallengesSearchSchema, toListParams } from './filters'

describe('toListParams', () => {
  it('lists active challenges the user has any role on by default', () => {
    expect(toListParams({})).toEqual({
      role: 'read',
      archived: false,
      visibility: undefined,
      q: undefined,
    })
  })

  it('passes the chosen filters through', () => {
    expect(
      toListParams({ archived: true, visibility: 'unlisted', role: 'admin', q: ' roads ' })
    ).toEqual({ role: 'admin', archived: true, visibility: 'unlisted', q: 'roads' })
  })

  it('drops a blank search', () => {
    expect(toListParams({ q: '   ' }).q).toBeUndefined()
  })
})

describe('countActiveFilters', () => {
  it('counts the menu choices that differ from their defaults, not the search', () => {
    expect(countActiveFilters({ q: 'roads' })).toBe(0)
    expect(countActiveFilters({ archived: true, role: 'admin' })).toBe(2)
  })
})

describe('manageChallengesSearchSchema', () => {
  it('ignores values it does not know', () => {
    expect(manageChallengesSearchSchema.parse({ visibility: 'secret', role: 'write' })).toEqual({})
  })
})
