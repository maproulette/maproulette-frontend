import type { ChallengeV3 } from '@/api/challenge'
import { basemapSelection, imageryBasemap } from '@/components/Map/basemap'
import { DIFFICULTY_ID } from '@/lib/challengeV3'
import { buildFormValues, type ChallengeFormValues } from './challengeFormSchema'

export const buildCloneFormValues = (
  source: ChallengeV3,
  projectId: number | undefined
): ChallengeFormValues => ({
  ...buildFormValues(undefined, projectId ?? 0),
  description: source.description,
  instruction: source.instruction,
  difficulty: DIFFICULTY_ID[source.difficulty],
  checkinComment: source.changeset_comment,
  checkinSource: source.changeset_source ?? '',
  basemap: basemapSelection(imageryBasemap(source.imagery)),
  basemapUrl: source.imagery?.startsWith('https://') ? source.imagery : '',
})
