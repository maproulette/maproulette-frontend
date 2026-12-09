import { describe, expect, it } from 'vitest'
import { isGlobalBbox, mergeMetadata, metadataFits, percentDone } from './challengeV3'

const counts = (open: number, resolved: number, closed = 0) => ({
  open,
  resolved,
  closed,
  by_resolution: { fixed: resolved, not_an_issue: 0, already_fixed: 0, cant_complete: 0 },
})

describe('percentDone', () => {
  it('is resolved out of open and resolved, leaving closed tasks out', () => {
    expect(percentDone(counts(3, 1, 10))).toBe(25)
  })

  it('reaches 100 only when nothing is open', () => {
    expect(percentDone(counts(1, 999))).toBe(99)
    expect(percentDone(counts(0, 5, 2))).toBe(100)
  })

  it('is 0 for a challenge with no open or resolved tasks', () => {
    expect(percentDone(counts(0, 0, 4))).toBe(0)
  })
})

describe('isGlobalBbox', () => {
  it('is true when the tasks span more than half the world either way', () => {
    expect(isGlobalBbox([-100, 0, 100, 1])).toBe(true)
    expect(isGlobalBbox([0, -50, 1, 50])).toBe(true)
    expect(isGlobalBbox([-10, -10, 10, 10])).toBe(false)
    expect(isGlobalBbox(null)).toBe(false)
  })
})

describe('metadataFits', () => {
  it('allows 64 KB of keys and values', () => {
    expect(metadataFits({ k: 'x'.repeat(64 * 1024 - 1) })).toBe(true)
    expect(metadataFits({ k: 'x'.repeat(64 * 1024) })).toBe(false)
  })

  it('counts bytes, not characters', () => {
    expect(metadataFits({ k: 'é'.repeat(32 * 1024) })).toBe(false)
  })
})

describe('mergeMetadata', () => {
  it('sets keys given a string and deletes keys given null', () => {
    expect(mergeMetadata({ a: '1', b: '2' }, { b: null, c: '3' })).toEqual({ a: '1', c: '3' })
  })
})
