import type { ChallengeV3 } from '@/api/challenge'
import type { CompletionMetrics } from '@/types/Challenge'
import { COOPERATIVE_TYPE_CHANGEFILE, COOPERATIVE_TYPE_TAGS } from './challengeTaxonomy'

export const OVERPASS_QUERY_KEY = 'maproulette.org/overpass_query'
/** The area that the query applies to, as JSON (`SavedArea`); absent for queries with no placeholders. */
export const OVERPASS_AREA_KEY = 'maproulette.org/overpass_area'
export const REMOTE_GEOJSON_URL_KEY = 'maproulette.org/remote_geojson_url'

export const mergeMetadata = (
  metadata: Record<string, string>,
  patch: Record<string, string | null>
): Record<string, string> => {
  const merged = { ...metadata }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete merged[key]
    else merged[key] = value
  }
  return merged
}

const MAX_METADATA_BYTES = 64 * 1024

export const metadataFits = (metadata: Record<string, string>): boolean => {
  const encoder = new TextEncoder()
  let bytes = 0
  for (const [key, value] of Object.entries(metadata)) {
    bytes += encoder.encode(key).length + encoder.encode(value).length
  }
  return bytes <= MAX_METADATA_BYTES
}

/** Whether the caller may change the challenge: they have write access or more. */
export const canManage = (challenge: ChallengeV3): boolean =>
  challenge.viewer?.role === 'write' || challenge.viewer?.role === 'admin'

/** Whether mappers can claim and complete the challenge's tasks. */
export const isWorkable = (challenge: ChallengeV3): boolean =>
  !challenge.paused && !challenge.archived

/** Whether the caller may archive the challenge: they're an admin, since it can't be undone. */
export const canArchive = (challenge: ChallengeV3): boolean =>
  challenge.viewer?.role === 'admin' && !challenge.archived

/** Whether the caller may delete the challenge: they're an admin and nobody has worked on it. */
export const canDelete = (challenge: ChallengeV3): boolean =>
  challenge.viewer?.role === 'admin' && challenge.last_activity_at === null

/** Whether the challenge can be made public, which requires it to have >0 tasks. */
export const canPublish = ({ counts }: ChallengeV3): boolean =>
  counts.open + counts.resolved + counts.closed > 0

const STALE_MONTHS = 6

/**
 * Whether nobody has worked on the challenge or uploaded its tasks for 6 months.
 * Excludes challenges younger than 6mo with no activity, as well as archived and
 * completed challenges.
 */
export const isStale = (challenge: ChallengeV3, now = new Date()): boolean => {
  if (challenge.archived || challenge.complete) return false
  const cutoff = new Date(now)
  cutoff.setMonth(cutoff.getMonth() - STALE_MONTHS)
  const before = (date: string | null) => date === null || new Date(date) < cutoff
  return (
    new Date(challenge.created_at) < cutoff &&
    before(challenge.tasks_refreshed_at) &&
    before(challenge.last_activity_at)
  )
}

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
