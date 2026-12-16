import { describe, expect, it } from 'vitest'
import type { DifficultyLevel } from './filterTypes'
import { difficultyMap, reverseDifficultyMap } from './filterUtils'

describe('difficultyMap', () => {
  it('maps "Any" to undefined (no difficulty filter applied)', () => {
    expect(difficultyMap.Any).toBeUndefined()
  })

  it('maps Easy/Normal/Expert to their numeric API values', () => {
    expect(difficultyMap.Easy).toBe(1)
    expect(difficultyMap.Normal).toBe(2)
    expect(difficultyMap.Expert).toBe(3)
  })
})

describe('reverseDifficultyMap', () => {
  it('is the exact inverse of difficultyMap for every defined numeric value', () => {
    const levels: DifficultyLevel[] = ['Easy', 'Normal', 'Expert']
    for (const level of levels) {
      const numeric = difficultyMap[level]
      expect(numeric).toBeDefined()
      expect(reverseDifficultyMap[numeric as number]).toBe(level)
    }
  })

  it('has exactly 3 entries, one per non-"Any" difficulty level', () => {
    expect(Object.keys(reverseDifficultyMap)).toHaveLength(3)
  })

  it('returns undefined for a value with no corresponding difficulty level', () => {
    expect(reverseDifficultyMap[0]).toBeUndefined()
    expect(reverseDifficultyMap[99]).toBeUndefined()
  })
})
