import type { ChallengeV3 } from '@/api/challenge'
import type { ChallengeCardChallenge } from '@/components/shared/ChallengeCard'
import { CHALLENGE_STATUS_FINISHED } from '@/lib/challengeStatus'
import {
  completionMetricsOf,
  cooperativeTypeId,
  DIFFICULTY_ID,
  isGlobalBbox,
  isStale,
} from '@/lib/challengeV3'

// TODO: drop once ChallengeCard reads v3 challenges directly
export const toChallengeCard = (challenge: ChallengeV3): ChallengeCardChallenge => ({
  id: challenge.id,
  name: challenge.name,
  status: challenge.complete ? CHALLENGE_STATUS_FINISHED : undefined,
  difficulty: DIFFICULTY_ID[challenge.difficulty],
  cooperativeType: cooperativeTypeId(challenge.cooperative),
  isGlobal: isGlobalBbox(challenge.bbox),
  completionMetrics: completionMetricsOf(challenge.counts),
  modified: Date.parse(challenge.modified_at),
  stale: isStale(challenge),
})
