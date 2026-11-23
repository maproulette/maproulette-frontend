import { describe, expect, it } from 'vitest'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildChallengeSubmission } from './challengeSubmission'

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

describe('buildChallengeSubmission', () => {
  describe('create mode (isCreate = true)', () => {
    it('defaults description and instruction to empty strings when blank', () => {
      const result = buildChallengeSubmission(
        { ...baseValues, description: '', instruction: '' },
        true
      )

      expect(result.description).toBe('')
      expect(result.instruction).toBe('')
    })

    it('appends the #maproulette hashtag to the changeset comment when it is missing', () => {
      const result = buildChallengeSubmission(
        { ...baseValues, checkinComment: '  Fixed roads  ' },
        true
      )

      expect(result.checkinComment).toBe('Fixed roads #maproulette')
    })

    it('does not treat a longer hashtag like #maproulette-beta as the #maproulette hashtag', () => {
      const result = buildChallengeSubmission(
        { ...baseValues, checkinComment: 'Fixed roads #maproulette-beta' },
        true
      )

      expect(result.checkinComment).toBe('Fixed roads #maproulette-beta #maproulette')
    })

    it('trims surrounding whitespace from the changeset source', () => {
      const result = buildChallengeSubmission(
        { ...baseValues, checkinSource: '  Bing; survey  ' },
        true
      )

      expect(result.checkinSource).toBe('Bing; survey')
    })
  })

  describe('edit mode (isCreate = false)', () => {
    it('sends only the metadata the form edits', () => {
      expect(buildChallengeSubmission(baseValues, false)).toEqual({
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
      const result = buildChallengeSubmission(
        { ...baseValues, description: '', instruction: '' },
        false
      )

      expect(result.description).toBeUndefined()
      expect(result.instruction).toBeUndefined()
    })

    it('leaves the changeset comment as entered, without appending the hashtag', () => {
      const result = buildChallengeSubmission(
        { ...baseValues, checkinComment: 'Fixed roads' },
        false
      )

      expect(result.checkinComment).toBe('Fixed roads')
    })
  })
})

describe('buildChallengeSubmission team image handling', () => {
  it('sends the chosen team image id', () => {
    const result = buildChallengeSubmission({ ...baseValues, ownerTeamId: 7 }, false)
    expect(result.ownerTeamId).toBe(7)
  })

  it('sends an explicit null to clear the image', () => {
    const result = buildChallengeSubmission({ ...baseValues, ownerTeamId: null }, false)
    // Omitting the key would mean "leave it alone" server-side, so clearing
    // has to be an explicit null rather than an absent field.
    expect('ownerTeamId' in result).toBe(true)
    expect(result.ownerTeamId).toBeNull()
  })

  it('sends the image id when creating too', () => {
    const result = buildChallengeSubmission({ ...baseValues, ownerTeamId: 3 }, true)
    expect(result.ownerTeamId).toBe(3)
  })

  it('leaves an edited challenge basemap alone when the basemap field was not changed', () => {
    const challengeData = buildChallengeSubmission(
      { ...baseValues, basemap: 'Esri World Imagery' },
      false,
      { defaultBasemap: 4, defaultBasemapId: 'EsriWorldImagery' }
    )

    expect(challengeData).not.toHaveProperty('defaultBasemap')
    expect(challengeData).not.toHaveProperty('defaultBasemapId')
    expect(challengeData).not.toHaveProperty('customBasemap')
  })

  it('treats a missing custom basemap url as no custom basemap', () => {
    const challengeData = buildChallengeSubmission(
      { ...baseValues, basemap: 'custom', basemapUrl: undefined },
      true
    )

    expect(challengeData).toMatchObject({
      defaultBasemap: -1,
      defaultBasemapId: null,
      customBasemap: null,
    })
  })
})

describe('buildChallengeSubmission keywords', () => {
  it.each([true, false])(
    'sends the category keywords plus the additional keywords as tags (isCreate=%s)',
    (isCreate) => {
      const challengeData = buildChallengeSubmission(
        { ...baseValues, category: 'water', additionalKeywords: 'lakes,,rivers' },
        isCreate
      )
      expect(challengeData.tags).toEqual(['natural', 'water', 'lakes', 'rivers'])
    }
  )

  it('sends no keywords for the Other category without additional keywords', () => {
    const challengeData = buildChallengeSubmission(baseValues, true)
    expect(challengeData.tags).toEqual([])
  })
})
