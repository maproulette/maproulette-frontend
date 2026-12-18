// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import {
  chosenExploreView,
  linkedExploreView,
  restoredExploreView,
  saveExploreView,
} from './exploreMapHash'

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

describe('linkedExploreView', () => {
  it('carries the view when the list is limited to the map', () => {
    expect(linkedExploreView('#11.5/6.4889/124.2166', 'grid-map')).toBe('11.5/6.4889/124.2166')
  })

  it.each(['grid', 'list'] as const)(
    'leaves out the view in the %s layout, where the list is not limited to the map',
    (viewMode) => {
      expect(linkedExploreView('#11.5/6.4889/124.2166', viewMode)).toBeUndefined()
    }
  )
})

describe('restoredExploreView', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('restores the last view the user left Explore at', () => {
    saveExploreView('#11/40.7908/-74.0112')

    expect(restoredExploreView()).toBe('11/40.7908/-74.0112')
  })

  it('restores nothing when the map was never moved', () => {
    expect(restoredExploreView()).toBeUndefined()

    saveExploreView('#2/0/0')

    expect(restoredExploreView()).toBeUndefined()
  })
})
