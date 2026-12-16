import { describe, expect, it } from 'vitest'
import { getCurrentMapStyle, saveMapImagery } from './mapStyles'

describe('getCurrentMapStyle', () => {
  it('returns the same object until the pick changes', () => {
    const first = getCurrentMapStyle()
    expect(getCurrentMapStyle()).toBe(first)
    saveMapImagery('Bing')
    expect(getCurrentMapStyle()).not.toBe(first)
    expect(getCurrentMapStyle()).toBe(getCurrentMapStyle())
  })
})
