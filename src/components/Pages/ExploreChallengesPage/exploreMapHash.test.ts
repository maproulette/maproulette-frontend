import { describe, expect, it } from 'vitest'
import { chosenExploreView } from './exploreMapHash'

describe('chosenExploreView', () => {
  it('carries a view the user moved the map to', () => {
    expect(chosenExploreView('11.5/6.4889/124.2166')).toBe('11.5/6.4889/124.2166')
    expect(chosenExploreView('#11.5/6.4889/124.2166')).toBe('11.5/6.4889/124.2166')
  })

  it('leaves out the untouched initial view so the challenge fits to its tasks', () => {
    expect(chosenExploreView('2/0/0')).toBeUndefined()
  })

  it('leaves out a hash that is not a map view', () => {
    expect(chosenExploreView('')).toBeUndefined()
    expect(chosenExploreView('comments')).toBeUndefined()
  })
})
