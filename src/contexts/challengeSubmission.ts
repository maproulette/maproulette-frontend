import { type BasemapSettings, basemapSubmission } from '@/components/Map/basemap'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildChallengeTags } from '@/components/Pages/ManagementPages/ManageChallengeNew/challengeKeywords'
import type { Challenge } from '@/types/Challenge'

const MAPROULETTE_HASHTAG = /(^|\s)#maproulette(?![\w-])/i

export const buildChallengeSubmission = (
  values: ChallengeFormValues,
  isCreate: boolean,
  storedBasemap?: BasemapSettings | null
) => {
  const challengeData: Partial<Challenge> & Record<string, unknown> = {
    name: values.name,
    description: isCreate ? values.description || '' : values.description || undefined,
    instruction: isCreate ? values.instruction || '' : values.instruction || undefined,
    difficulty: values.difficulty,
    tags: buildChallengeTags(values.category, values.additionalKeywords),
  }

  // Always sent, including as an explicit null: the backend treats a missing
  // key as "leave ownership alone", so omitting it would make handing a
  // challenge back from a team impossible.
  challengeData.ownerTeamId = values.ownerTeamId ?? null

  const checkinComment = values.checkinComment.trim()
  challengeData.checkinComment =
    isCreate && !MAPROULETTE_HASHTAG.test(checkinComment)
      ? `${checkinComment} #maproulette`
      : checkinComment
  challengeData.checkinSource = values.checkinSource.trim()
  Object.assign(
    challengeData,
    basemapSubmission(values.basemap, values.basemapUrl ?? '', storedBasemap)
  )

  return challengeData
}
