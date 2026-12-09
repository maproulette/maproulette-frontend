import type { ChallengeV3 } from '@/api/challenge'
import type { CompletionMetrics } from '@/types/Challenge'
import { COOPERATIVE_TYPE_CHANGEFILE, COOPERATIVE_TYPE_TAGS } from './challengeTaxonomy'

export const OVERPASS_QUERY_KEY = 'maproulette.org/overpass_query'
export const REMOTE_GEOJSON_URL_KEY = 'maproulette.org/remote_geojson_url'

/** Whether the caller may change the challenge: they have write access or more. */
export const canManage = (challenge: ChallengeV3): boolean =>
  challenge.viewer?.role === 'write' || challenge.viewer?.role === 'admin'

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

// TODO: drop these once the helpers that take v2's numeric codes and metrics are gone
export const DIFFICULTY_ID = { easy: 1, normal: 2, expert: 3 } as const

export const cooperativeTypeId = (cooperative: ChallengeV3['cooperative']) =>
  cooperative === 'tag_fix'
    ? COOPERATIVE_TYPE_TAGS
    : cooperative === 'change_file'
      ? COOPERATIVE_TYPE_CHANGEFILE
      : undefined

/**
 * Completion metrics in API v2 shape (some helper functions take these).
 * TODO: refactor to remove this later
 */
export const completionMetricsOf = ({
  open,
  resolved,
  closed,
  by_resolution: r,
}: ChallengeV3['counts']): CompletionMetrics => ({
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
})
