import type { ChallengePatch, ChallengeV3, NewChallenge } from '@/api/challenge'
import { basemapImagery } from '@/components/Map/basemap'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'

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

/**
 * The body of `PATCH /challenges/:id`: only the fields that differ from the
 * stored challenge. Unlike create, the changeset comment is saved as entered.
 */
export const buildChallengePatch = (
  values: ChallengeFormValues,
  challenge: ChallengeV3
): ChallengePatch => {
  const fields = {
    name: values.name,
    description: values.description,
    instruction: values.instruction,
    difficulty: DIFFICULTIES[values.difficulty - 1],
    changeset_comment: values.checkinComment.trim(),
    changeset_source: values.checkinSource.trim(),
    imagery: basemapImagery(values.basemap, values.basemapUrl ?? '', challenge.imagery),
  } satisfies ChallengePatch
  return Object.fromEntries(
    Object.entries(fields).filter(([key, value]) => value !== challenge[key as keyof typeof fields])
  )
}
