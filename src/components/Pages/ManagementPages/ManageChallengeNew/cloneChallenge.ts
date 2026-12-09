import type { ChallengeV3 } from '@/api/challenge'
import { buildFormValues, type ChallengeFormValues } from './challengeFormSchema'

export const buildCloneFormValues = (
  source: ChallengeV3,
  projectId: number | undefined
): ChallengeFormValues => ({
  ...buildFormValues(source, projectId ?? 0),
  name: '',
  automatedEditsCodeAgreement: false,
})
