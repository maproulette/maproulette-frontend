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
  basemap: 'none',
  basemapUrl: '',
  automatedEditsCodeAgreement: true,
}

describe('buildNewChallenge', () => {
  it('sends the settings v3 takes', () => {
    expect(
      buildNewChallenge({ ...baseValues, difficulty: 3, basemap: 'Bing Aerial' }, null, {
        'maproulette.org/overpass_query': 'nwr[shop];out;',
      })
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
    const result = buildNewChallenge({ ...baseValues, checkinComment: '  Fixed roads  ' }, null, {})
    expect(result.changeset_comment).toBe('Fixed roads #maproulette')
  })

  it('does not treat a longer hashtag like #maproulette-beta as the #maproulette hashtag', () => {
    const result = buildNewChallenge(
      { ...baseValues, checkinComment: 'Fixed roads #maproulette-beta' },
      null,
      {}
    )
    expect(result.changeset_comment).toBe('Fixed roads #maproulette-beta #maproulette')
  })

  it('trims surrounding whitespace from the changeset source', () => {
    const result = buildNewChallenge({ ...baseValues, checkinSource: '  Bing; survey  ' }, null, {})
    expect(result.changeset_source).toBe('Bing; survey')
  })

  it('keeps the imagery it was filled from when the basemap is left as it was', () => {
    const result = buildNewChallenge({ ...baseValues, basemap: 'current' }, 'King_WA_2021', {})
    expect(result.imagery).toBe('King_WA_2021')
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
        { ...baseValues, name: 'Renamed', difficulty: 1, basemap: 'Bing Aerial' },
        stored
      )
    ).toEqual({ name: 'Renamed', difficulty: 'easy', imagery: 'Bing' })
  })

  it('leaves the changeset comment as entered, without appending the hashtag', () => {
    expect(buildChallengePatch({ ...baseValues, checkinComment: ' Fixed roads ' }, stored)).toEqual(
      { changeset_comment: 'Fixed roads' }
    )
  })

  it('leaves imagery the form has no option for alone', () => {
    expect(
      buildChallengePatch(
        { ...baseValues, basemap: 'current' },
        { ...stored, imagery: 'King_WA_2021' }
      )
    ).toEqual({})
  })

  it('clears the imagery when the basemap is no longer overridden', () => {
    expect(buildChallengePatch(baseValues, { ...stored, imagery: 'Bing' })).toEqual({
      imagery: null,
    })
  })
})
