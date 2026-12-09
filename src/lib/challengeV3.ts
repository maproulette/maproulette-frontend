import type { ChallengeV3 } from '@/api/challenge'
import { COOPERATIVE_TYPE_CHANGEFILE, COOPERATIVE_TYPE_TAGS } from './challengeTaxonomy'

/**
 * How much of the challenge's work is done, as an integer percent. Excludes tasks which
 * were taken out of the queue (status 9 / closed). Rounded down so that 100% is only
 * shown if the challenge is truly complete.
 */
export const percentDone = ({ open, resolved }: ChallengeV3['counts']): number =>
  open + resolved === 0 ? 0 : Math.floor((resolved / (open + resolved)) * 100)

/** Matches the server-computed field in API v2 */
export const isGlobalBbox = (bbox: ChallengeV3['bbox']): boolean =>
  !!bbox && (bbox[2] - bbox[0] > 180 || bbox[3] - bbox[1] > 90)

// TODO: drop these once the helpers that take v2's numeric codes are gone
export const DIFFICULTY_ID = { easy: 1, normal: 2, expert: 3 } as const

export const cooperativeTypeId = (cooperative: ChallengeV3['cooperative']) =>
  cooperative === 'tag_fix'
    ? COOPERATIVE_TYPE_TAGS
    : cooperative === 'change_file'
      ? COOPERATIVE_TYPE_CHANGEFILE
      : undefined
