import { describe, expect, it } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import {
  canDelete,
  canPublish,
  isGlobalBbox,
  isStale,
  mergeMetadata,
  metadataFits,
  percentDone,
} from './challengeV3'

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

describe('canPublish', () => {
  it('needs a task, counting closed ones', () => {
    expect(canPublish({ counts: counts(0, 0, 0) } as ChallengeV3)).toBe(false)
    expect(canPublish({ counts: counts(0, 0, 1) } as ChallengeV3)).toBe(true)
    expect(canPublish({ counts: counts(0, 2) } as ChallengeV3)).toBe(true)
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

describe('canDelete', () => {
  const challenge = (role: 'admin' | 'write' | null, lastActivity: string | null) =>
    ({ viewer: { role }, last_activity_at: lastActivity }) as ChallengeV3

  it('lets an admin delete a challenge nobody has worked on', () => {
    expect(canDelete(challenge('admin', null))).toBe(true)
  })

  it('refuses once someone has worked on it, or to anyone but an admin', () => {
    expect(canDelete(challenge('admin', '2026-12-01T00:00:00Z'))).toBe(false)
    expect(canDelete(challenge('write', null))).toBe(false)
    expect(canDelete({ viewer: null, last_activity_at: null } as ChallengeV3)).toBe(false)
  })
})

describe('isStale', () => {
  const now = new Date('2026-12-09T00:00:00Z')
  const challenge = (props: Partial<ChallengeV3>) =>
    ({
      archived: false,
      complete: false,
      created_at: '2025-01-01T00:00:00Z',
      tasks_refreshed_at: '2025-01-01T00:00:00Z',
      last_activity_at: null,
      ...props,
    }) as ChallengeV3

  it('is stale after 6 months without an upload or mapper activity', () => {
    expect(isStale(challenge({}), now)).toBe(true)
    expect(isStale(challenge({ last_activity_at: '2026-05-01T00:00:00Z' }), now)).toBe(true)
  })

  it('is fresh after a recent upload or recent activity', () => {
    expect(isStale(challenge({ tasks_refreshed_at: '2026-11-01T00:00:00Z' }), now)).toBe(false)
    expect(isStale(challenge({ last_activity_at: '2026-07-01T00:00:00Z' }), now)).toBe(false)
  })

  it("isn't stale while young, archived or complete", () => {
    expect(
      isStale(challenge({ created_at: '2026-10-01T00:00:00Z', tasks_refreshed_at: null }), now)
    ).toBe(false)
    expect(isStale(challenge({ archived: true }), now)).toBe(false)
    expect(isStale(challenge({ complete: true }), now)).toBe(false)
  })
})
