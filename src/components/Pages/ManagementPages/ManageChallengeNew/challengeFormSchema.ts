import { z } from 'zod'
import { basemapSelection } from '@/components/Map/basemap'
import type { useIntl } from '@/i18n'
import type { Challenge } from '@/types/Challenge'
import { CHALLENGE_CATEGORIES, splitChallengeKeywords } from './challengeKeywords'

type T = ReturnType<typeof useIntl>['t']

// Building the schema requires translated validation messages, so it's built
// from a function (called from within the component, where `t` is available)
// rather than as a static module-level constant.
const makeBaseChallengeFormSchema = (t: T) =>
  z.object({
    projectId: z
      .number()
      .min(1, t({ id: 'common.pleaseSelectAProject', defaultMessage: 'Please select a project' })),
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
    category: z.enum(CHALLENGE_CATEGORIES),
    additionalKeywords: z.string().optional().or(z.literal('')),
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
    // The team that owns this challenge, or null for no team. Owning it hands
    // the team's managers the run of the challenge and puts the team's image
    // on its card. Whether the id is one the user may actually use is enforced
    // server-side, since the picker only ever offers teams they manage.
    // Basemap the challenge forces on its maps: a bundled style's name,
    // `custom` (paired with basemapUrl), or `none` to leave the mapper's own
    // preference in charge.
    basemap: z.string(),
    basemapUrl: z.string().optional().or(z.literal('')),
    ownerTeamId: z.number().nullable(),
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
  challenge: Challenge | undefined,
  projectId: number
): ChallengeFormValues => ({
  projectId: challenge?.parent ?? projectId,
  name: challenge?.name ?? '',
  description: challenge?.description ?? '',
  instruction: challenge?.instruction ?? '',
  difficulty: challenge?.difficulty ?? 2,
  ...splitChallengeKeywords(challenge?.tags),
  checkinComment: challenge?.checkinComment ?? '',
  checkinSource: challenge?.checkinSource ?? '',
  basemap: basemapSelection(challenge),
  basemapUrl: challenge?.customBasemap ?? '',
  ownerTeamId: challenge?.ownerTeamId ?? null,
  // Editing an existing challenge isn't an automated edit, so the agreement is
  // pre-satisfied; new challenges must explicitly accept it (see schema).
  automatedEditsCodeAgreement: challenge !== undefined,
})
