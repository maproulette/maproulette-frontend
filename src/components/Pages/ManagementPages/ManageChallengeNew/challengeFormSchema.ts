import { z } from 'zod'
import type { ChallengeV3 } from '@/api/challenge'
import { basemapSelection, imageryBasemap } from '@/components/Map/basemap'
import type { useIntl } from '@/i18n'
import { DIFFICULTY_ID } from '@/lib/challengeV3'

type T = ReturnType<typeof useIntl>['t']

// Building the schema requires translated validation messages, so it's built
// from a function (called from within the component, where `t` is available)
// rather than as a static module-level constant.
const makeBaseChallengeFormSchema = (t: T) =>
  z.object({
    projectId: z.number(), // 0 means leave the challenge in the user's default (home) project
    name: z
      .string()
      .min(
        3,
        t({
          id: 'manageChallengeNew.challengeForm.validation.nameMinLength',
          defaultMessage: 'Challenge name must be at least 3 characters',
        })
      )
      .max(255),
    description: z.string().min(
      1,
      t({
        id: 'manageChallengeNew.challengeForm.validation.descriptionRequired',
        defaultMessage: 'Description is required',
      })
    ),
    instruction: z.string().min(
      1,
      t({
        id: 'manageChallengeNew.challengeForm.validation.instructionRequired',
        defaultMessage: 'Instructions are required',
      })
    ),
    difficulty: z.number().min(1).max(3),
    checkinComment: z
      .string()
      .trim()
      .min(
        1,
        t({
          id: 'manageChallengeNew.challengeForm.validation.checkinCommentRequired',
          defaultMessage: 'A changeset comment is required',
        })
      ),
    checkinSource: z
      .string()
      .trim()
      .min(
        1,
        t({
          id: 'manageChallengeNew.challengeForm.validation.checkinSourceRequired',
          defaultMessage: 'A changeset source is required',
        })
      ),
    // Basemap the challenge forces on its maps: a bundled style's name,
    // `custom` (paired with basemapUrl), or `none` to leave the mapper's own
    // preference in charge.
    basemap: z.string(),
    basemapUrl: z.string().optional().or(z.literal('')),
    automatedEditsCodeAgreement: z.boolean(),
  })

export type ChallengeFormValues = z.infer<ReturnType<typeof makeBaseChallengeFormSchema>>

export const makeChallengeFormSchema = (isEdit: boolean, t: T) =>
  makeBaseChallengeFormSchema(t).superRefine((data, ctx) => {
    if (!isEdit && data.automatedEditsCodeAgreement !== true) {
      ctx.addIssue({
        code: 'custom',
        path: ['automatedEditsCodeAgreement'],
        message: t({
          id: 'manageChallengeNew.challengeForm.validation.agreementRequired',
          defaultMessage: 'You must read and accept the Automated Edits code of conduct',
        }),
      })
    }
  })

export const buildFormValues = (
  challenge: ChallengeV3 | undefined,
  projectId: number
): ChallengeFormValues => ({
  projectId,
  name: challenge?.name ?? '',
  description: challenge?.description ?? '',
  instruction: challenge?.instruction ?? '',
  difficulty: challenge ? DIFFICULTY_ID[challenge.difficulty] : 2,
  checkinComment: challenge?.changeset_comment ?? '',
  checkinSource: challenge?.changeset_source ?? '',
  basemap: basemapSelection(imageryBasemap(challenge?.imagery ?? null)),
  basemapUrl: challenge?.imagery?.startsWith('https://') ? challenge.imagery : '',
  // Editing an existing challenge isn't an automated edit, so the agreement is
  // pre-satisfied; new challenges must explicitly accept it (see schema).
  automatedEditsCodeAgreement: challenge !== undefined,
})
