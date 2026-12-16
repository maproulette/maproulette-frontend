import { describe, expect, it } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildChallengePatch, buildNewChallenge } from './challengeSubmission'

const baseValues: ChallengeFormValues = {
  projectId: 1,
  name: 'A challenge',
  description: 'A description',
  instruction: 'Some instructions',
  difficulty: 2,
  checkinComment: 'Fixed roads #maproulette',
  checkinSource: 'Bing',
  imagerySource: 'none',
  imageryId: '',
  imageryUrl: '',
  automatedEditsCodeAgreement: true,
}

describe('buildNewChallenge', () => {
  it('sends the settings v3 takes', () => {
    expect(
      buildNewChallenge(
        { ...baseValues, difficulty: 3, imagerySource: 'index', imageryId: 'Bing' },
        {
          'maproulette.org/overpass_query': 'nwr[shop];out;',
        }
      )
    ).toEqual({
      name: 'A challenge',
      description: 'A description',
      instruction: 'Some instructions',
      difficulty: 'expert',
      changeset_comment: 'Fixed roads #maproulette',
      changeset_source: 'Bing',
      imagery: 'Bing',
      metadata: { 'maproulette.org/overpass_query': 'nwr[shop];out;' },
    })
  })

  it('appends the #maproulette hashtag to the changeset comment when it is missing', () => {
    const result = buildNewChallenge({ ...baseValues, checkinComment: '  Fixed roads  ' }, {})
    expect(result.changeset_comment).toBe('Fixed roads #maproulette')
  })

  it('does not add a second hashtag when the comment already has one in another case', () => {
    const result = buildNewChallenge(
      { ...baseValues, checkinComment: 'Checked springs #MapRoulette' },
      {}
    )
    expect(result.changeset_comment).toBe('Checked springs #MapRoulette')
  })

  it('does not treat a longer hashtag like #maproulette-beta as the #maproulette hashtag', () => {
    const result = buildNewChallenge(
      { ...baseValues, checkinComment: 'Fixed roads #maproulette-beta' },
      {}
    )
    expect(result.changeset_comment).toBe('Fixed roads #maproulette-beta #maproulette')
  })

  it('trims surrounding whitespace from the changeset source', () => {
    const result = buildNewChallenge({ ...baseValues, checkinSource: '  Bing; survey  ' }, {})
    expect(result.changeset_source).toBe('Bing; survey')
  })

  it('sends the field of the chosen imagery source only', () => {
    const values = { ...baseValues, imageryId: 'Bing', imageryUrl: 'https://t/{z}/{x}/{y}' }
    expect(buildNewChallenge({ ...values, imagerySource: 'custom' }, {}).imagery).toBe(
      'https://t/{z}/{x}/{y}'
    )
    expect(buildNewChallenge({ ...values, imagerySource: 'none' }, {}).imagery).toBeNull()
  })
})

describe('buildChallengePatch', () => {
  const stored = {
    name: 'A challenge',
    description: 'A description',
    instruction: 'Some instructions',
    difficulty: 'normal',
    changeset_comment: 'Fixed roads #maproulette',
    changeset_source: 'Bing',
    imagery: null,
  } as unknown as ChallengeV3

  it('sends nothing when nothing changed', () => {
    expect(buildChallengePatch(baseValues, stored)).toEqual({})
  })

  it('sends only the changed fields', () => {
    expect(
      buildChallengePatch(
        {
          ...baseValues,
          name: 'Renamed',
          difficulty: 1,
          imagerySource: 'index',
          imageryId: 'Bing',
        },
        stored
      )
    ).toEqual({ name: 'Renamed', difficulty: 'easy', imagery: 'Bing' })
  })

  it('leaves the changeset comment as entered, without appending the hashtag', () => {
    expect(buildChallengePatch({ ...baseValues, checkinComment: ' Fixed roads ' }, stored)).toEqual(
      { changeset_comment: 'Fixed roads' }
    )
  })

  it('leaves unchanged imagery alone, even an id the index no longer has', () => {
    expect(
      buildChallengePatch(
        { ...baseValues, imagerySource: 'index', imageryId: 'Gone_2019' },
        { ...stored, imagery: 'Gone_2019' }
      )
    ).toEqual({})
  })

  it('clears the imagery when it is set to none', () => {
    expect(buildChallengePatch(baseValues, { ...stored, imagery: 'Bing' })).toEqual({
      imagery: null,
    })
  })
})
