import type { ChallengeV3 } from '@/api/challenge'
import type { ChallengeCardChallenge } from '@/components/shared/ChallengeCard'
import { CHALLENGE_STATUS_FINISHED } from '@/lib/challengeStatus'
import { COOPERATIVE_TYPE_CHANGEFILE, COOPERATIVE_TYPE_TAGS } from '@/lib/challengeTaxonomy'

const DIFFICULTY = { easy: 1, normal: 2, expert: 3 } as const

// TODO: drop once ChallengeCard reads v3 challenges directly
export const toChallengeCard = (challenge: ChallengeV3): ChallengeCardChallenge => {
  const { open, resolved, closed, by_resolution: r } = challenge.counts
  return {
    id: challenge.id,
    name: challenge.name,
    status: challenge.complete ? CHALLENGE_STATUS_FINISHED : undefined,
    difficulty: DIFFICULTY[challenge.difficulty],
    cooperativeType:
      challenge.cooperative === 'tag_fix'
        ? COOPERATIVE_TYPE_TAGS
        : challenge.cooperative === 'change_file'
          ? COOPERATIVE_TYPE_CHANGEFILE
          : undefined,
    modified: Date.parse(challenge.modified_at),
    lastTaskRefresh: challenge.tasks_refreshed_at ? Date.parse(challenge.tasks_refreshed_at) : null,
    completionMetrics: {
      total: open + resolved + closed,
      available: open,
      fixed: r.fixed,
      falsePositive: r.not_an_issue,
      alreadyFixed: r.already_fixed,
      tooHard: r.cant_complete,
      skipped: 0,
      deleted: 0,
      answered: 0,
      validated: 0,
      disabled: closed,
      tasksRemaining: open,
    },
  }
}
