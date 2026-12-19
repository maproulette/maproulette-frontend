import { describe, expect, it } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import { toChallengeCard } from './toChallengeCard'

const challenge = (props: Partial<ChallengeV3>) =>
  ({
    id: 1,
    name: 'Fix roads',
    difficulty: 'normal',
    cooperative: null,
    complete: false,
    archived: false,
    bbox: [-1, -1, 1, 1],
    counts: {
      open: 1,
      resolved: 0,
      closed: 0,
      by_resolution: { fixed: 0, not_an_issue: 0, already_fixed: 0, cant_complete: 0 },
    },
    created_at: new Date().toISOString(),
    tasks_refreshed_at: null,
    last_activity_at: null,
    ...props,
  }) as ChallengeV3

describe('toChallengeCard', () => {
  it('marks a challenge nobody has touched in over 6 months as stale', () => {
    expect(toChallengeCard(challenge({})).stale).toBe(false)
    expect(toChallengeCard(challenge({ created_at: '2020-01-01T00:00:00Z' })).stale).toBe(true)
  })

  it('marks a challenge whose tasks span half the world as global', () => {
    expect(toChallengeCard(challenge({})).isGlobal).toBe(false)
    expect(toChallengeCard(challenge({ bbox: [-170, -10, 170, 10] })).isGlobal).toBe(true)
  })
})
