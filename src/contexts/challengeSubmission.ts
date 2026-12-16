import type { ChallengePatch, ChallengeV3, NewChallenge } from '@/api/challenge'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'

const MAPROULETTE_HASHTAG = /(^|\s)#maproulette(?![\w-])/i

const withHashtag = (comment: string) =>
  MAPROULETTE_HASHTAG.test(comment) ? comment : `${comment} #maproulette`

const DIFFICULTIES = ['easy', 'normal', 'expert'] as const

export const formImagery = (
  values: Pick<ChallengeFormValues, 'imagerySource' | 'imageryId' | 'imageryUrl'>
): string | null =>
  values.imagerySource === 'index'
    ? values.imageryId
    : values.imagerySource === 'custom'
      ? values.imageryUrl
      : null

/** The body of `POST /challenges`. */
export const buildNewChallenge = (
  values: ChallengeFormValues,
  metadata: Record<string, string>
): NewChallenge => ({
  name: values.name,
  description: values.description,
  instruction: values.instruction,
  difficulty: DIFFICULTIES[values.difficulty - 1],
  changeset_comment: withHashtag(values.checkinComment.trim()),
  changeset_source: values.checkinSource.trim(),
  imagery: formImagery(values),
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
    imagery: formImagery(values),
  } satisfies ChallengePatch
  return Object.fromEntries(
    Object.entries(fields).filter(([key, value]) => value !== challenge[key as keyof typeof fields])
  )
}
