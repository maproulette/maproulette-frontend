import { z } from 'zod'
import type { ChallengeV3 } from '@/api/challenge'
import { type TemplateProblem, templateProblem } from '@/components/Map/imagery'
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
    imagerySource: z.enum(['none', 'index', 'custom']),
    imageryId: z.string(),
    imageryUrl: z.string().trim(),
    automatedEditsCodeAgreement: z.boolean(),
  })

export type ChallengeFormValues = z.infer<ReturnType<typeof makeBaseChallengeFormSchema>>

const templateMessage = (problem: TemplateProblem, t: T): string => {
  switch (problem) {
    case 'notHttps':
      return t({
        id: 'manageChallengeNew.challengeForm.validation.imageryNotHttps',
        defaultMessage: 'Enter a URL starting with https://, with no spaces',
      })
    case 'noPlaceholders':
      return t({
        id: 'manageChallengeNew.challengeForm.validation.imageryNoPlaceholders',
        defaultMessage: 'The URL has no tile or WMS placeholders',
      })
  }
}

export const makeChallengeFormSchema = (isEdit: boolean, t: T) =>
  makeBaseChallengeFormSchema(t).superRefine((data, ctx) => {
    if (data.imagerySource === 'index' && !data.imageryId) {
      ctx.addIssue({
        code: 'custom',
        path: ['imageryId'],
        message: t({
          id: 'manageChallengeNew.challengeForm.validation.imageryIdRequired',
          defaultMessage: 'Choose a layer',
        }),
      })
    }
    if (data.imagerySource === 'custom' && !data.imageryUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['imageryUrl'],
        message: t({
          id: 'manageChallengeNew.challengeForm.validation.imageryUrlRequired',
          defaultMessage: 'Enter the tile URL',
        }),
      })
    }
    const problem =
      data.imagerySource === 'custom' && data.imageryUrl && templateProblem(data.imageryUrl)
    if (problem) {
      ctx.addIssue({ code: 'custom', path: ['imageryUrl'], message: templateMessage(problem, t) })
    }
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

const imageryValues = (imagery: string | null) =>
  imagery === null
    ? { imagerySource: 'none' as const, imageryId: '', imageryUrl: '' }
    : imagery.startsWith('https://')
      ? { imagerySource: 'custom' as const, imageryId: '', imageryUrl: imagery }
      : { imagerySource: 'index' as const, imageryId: imagery, imageryUrl: '' }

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
  ...imageryValues(challenge?.imagery ?? null),
  // Editing an existing challenge isn't an automated edit, so the agreement is
  // pre-satisfied; new challenges must explicitly accept it (see schema).
  automatedEditsCodeAgreement: challenge !== undefined,
})
