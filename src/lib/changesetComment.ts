import type { ChallengeV3 } from '@/api/challenge'
import { substituteTaskProperties } from '@/components/TaskInfoPanel/taskUtils/propertyUtils'
import type { Task } from '@/types/Task'

const SHORT_URL = window.env.VITE_SHORT_URL

/**
 * Short link back to a task (e.g. "mpr.lt/c/49104/t/248076410"), or null when
 * no short-URL host is configured via VITE_SHORT_URL.
 */
export const taskShortLink = (challengeId: number, taskId: number): string | null =>
  SHORT_URL ? `${SHORT_URL}/c/${challengeId}/t/${taskId}` : null

/**
 * Build the OSM changeset comment for a task: the challenge's check-in comment
 * with `{{property}}` tags filled in from the task's properties, and a short
 * link back to the task on MapRoulette. Used by both the embedded and external
 * editor paths so they check in identically.
 *
 * The short link is omitted for unlisted challenges and when VITE_SHORT_URL is
 * unset.
 */
export const buildChangesetComment = (
  challenge: Pick<ChallengeV3, 'id' | 'visibility' | 'changeset_comment'>,
  task: Task
): string => {
  const link = challenge.visibility === 'public' ? taskShortLink(challenge.id, task.id) : null
  const checkinComment = substituteTaskProperties(challenge.changeset_comment, task)
  return (link ? `${checkinComment} ${link}` : checkinComment).trim()
}
