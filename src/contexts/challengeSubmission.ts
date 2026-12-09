import type { NewChallenge } from '@/api/challenge'
import { type BasemapSettings, basemapImagery, basemapSubmission } from '@/components/Map/basemap'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildChallengeTags } from '@/components/Pages/ManagementPages/ManageChallengeNew/challengeKeywords'
import type { Challenge } from '@/types/Challenge'

const MAPROULETTE_HASHTAG = /(^|\s)#maproulette(?![\w-])/i

const withHashtag = (comment: string) =>
  MAPROULETTE_HASHTAG.test(comment) ? comment : `${comment} #maproulette`

const DIFFICULTIES = ['easy', 'normal', 'expert'] as const

/**
 * The body of `POST /challenges`. `imagery` is what the form was filled from,
 * kept when the basemap selection is `current`.
 */
export const buildNewChallenge = (
  values: ChallengeFormValues,
  imagery: string | null,
  metadata: Record<string, string>
): NewChallenge => ({
  name: values.name,
  description: values.description,
  instruction: values.instruction,
  difficulty: DIFFICULTIES[values.difficulty - 1],
  changeset_comment: withHashtag(values.checkinComment.trim()),
  changeset_source: values.checkinSource.trim(),
  imagery: basemapImagery(values.basemap, values.basemapUrl ?? '', imagery),
  metadata,
})

/** The body of v2's `PUT /challenge/:id`. */
export const buildChallengeSubmission = (
  values: ChallengeFormValues,
  storedBasemap?: BasemapSettings | null
) => {
  const challengeData: Partial<Challenge> & Record<string, unknown> = {
    name: values.name,
    description: values.description || undefined,
    instruction: values.instruction || undefined,
    difficulty: values.difficulty,
    tags: buildChallengeTags(values.category, values.additionalKeywords),
  }

  // Always sent, including as an explicit null: the backend treats a missing
  // key as "leave ownership alone", so omitting it would make handing a
  // challenge back from a team impossible.
  challengeData.ownerTeamId = values.ownerTeamId ?? null

  challengeData.checkinComment = values.checkinComment.trim()
  challengeData.checkinSource = values.checkinSource.trim()
  Object.assign(
    challengeData,
    basemapSubmission(values.basemap, values.basemapUrl ?? '', storedBasemap)
  )

  return challengeData
}
