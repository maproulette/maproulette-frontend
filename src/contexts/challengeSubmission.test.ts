import { describe, expect, it } from 'vitest'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildChallengeSubmission, buildNewChallenge } from './challengeSubmission'

const baseValues: ChallengeFormValues = {
  projectId: 1,
  name: 'A challenge',
  description: 'A description',
  instruction: 'Some instructions',
  difficulty: 2,
  category: 'other',
  additionalKeywords: '',
  checkinComment: 'Fixed roads #maproulette',
  checkinSource: 'Bing',
  basemap: 'none',
  basemapUrl: '',
  ownerTeamId: null,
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

describe('buildChallengeSubmission', () => {
  it('sends only the metadata the form edits', () => {
    expect(buildChallengeSubmission(baseValues)).toEqual({
      name: 'A challenge',
      description: 'A description',
      instruction: 'Some instructions',
      difficulty: 2,
      tags: [],
      checkinComment: 'Fixed roads #maproulette',
      checkinSource: 'Bing',
      ownerTeamId: null,
      defaultBasemap: -1,
      defaultBasemapId: null,
      customBasemap: null,
    })
  })

  it('sets description and instruction to undefined (not empty string) when blank', () => {
    const result = buildChallengeSubmission({ ...baseValues, description: '', instruction: '' })

    expect(result.description).toBeUndefined()
    expect(result.instruction).toBeUndefined()
  })

  it('leaves the changeset comment as entered, without appending the hashtag', () => {
    const result = buildChallengeSubmission({ ...baseValues, checkinComment: 'Fixed roads' })
    expect(result.checkinComment).toBe('Fixed roads')
  })

  it('sends the owning team', () => {
    expect(buildChallengeSubmission({ ...baseValues, ownerTeamId: 7 }).ownerTeamId).toBe(7)
  })

  it('sends an explicit null to clear the owning team', () => {
    const result = buildChallengeSubmission({ ...baseValues, ownerTeamId: null })
    // Omitting the key would mean "leave it alone" server-side, so clearing
    // has to be an explicit null rather than an absent field.
    expect('ownerTeamId' in result).toBe(true)
    expect(result.ownerTeamId).toBeNull()
  })

  it('leaves the basemap alone when the basemap field was not changed', () => {
    const challengeData = buildChallengeSubmission(
      { ...baseValues, basemap: 'Esri World Imagery' },
      { defaultBasemap: 4, defaultBasemapId: 'EsriWorldImagery' }
    )

    expect(challengeData).not.toHaveProperty('defaultBasemap')
    expect(challengeData).not.toHaveProperty('defaultBasemapId')
    expect(challengeData).not.toHaveProperty('customBasemap')
  })

  it('treats a missing custom basemap url as no custom basemap', () => {
    const challengeData = buildChallengeSubmission({
      ...baseValues,
      basemap: 'custom',
      basemapUrl: undefined,
    })

    expect(challengeData).toMatchObject({
      defaultBasemap: -1,
      defaultBasemapId: null,
      customBasemap: null,
    })
  })

  it('sends the category keywords plus the additional keywords as tags', () => {
    const challengeData = buildChallengeSubmission({
      ...baseValues,
      category: 'water',
      additionalKeywords: 'lakes,,rivers',
    })
    expect(challengeData.tags).toEqual(['natural', 'water', 'lakes', 'rivers'])
  })

  it('sends no keywords for the Other category without additional keywords', () => {
    expect(buildChallengeSubmission(baseValues).tags).toEqual([])
  })
})
