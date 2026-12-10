import { describe, expect, it } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import { buildCloneFormValues } from './cloneChallenge'

const source = {
  id: 5,
  name: 'Source',
  description: 'Desc',
  instruction: 'Do it',
  difficulty: 'expert',
  changeset_comment: 'Fix #maproulette',
  changeset_source: null,
  imagery: 'EsriWorldImagery',
} as unknown as ChallengeV3

describe('buildCloneFormValues', () => {
  it('prefills the form from the source with a blank name', () => {
    expect(buildCloneFormValues(source, 9)).toMatchObject({
      projectId: 9,
      name: '',
      description: 'Desc',
      instruction: 'Do it',
      difficulty: 3,
      checkinComment: 'Fix #maproulette',
      checkinSource: '',
      imagerySource: 'index',
      imageryId: 'EsriWorldImagery',
      automatedEditsCodeAgreement: false,
    })
  })

  it('leaves the project empty when no target project is given', () => {
    expect(buildCloneFormValues(source, undefined).projectId).toBe(0)
  })
})
