/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addCustomBaseLayer,
  getCustomBaseLayers,
  removeCustomBaseLayer,
} from './customBaseLayers.ts'

beforeEach(() => {
  localStorage.clear()
})

describe('storage', () => {
  it('round-trips added layers', () => {
    const created = addCustomBaseLayer({
      name: 'Mine',
      url: 'https://e.org/{z}/{x}/{y}',
    })
    expect(created.id).toBeTruthy()
    expect(getCustomBaseLayers()).toHaveLength(1)
    expect(getCustomBaseLayers()[0].name).toBe('Mine')
  })

  it('removes by id and leaves the others', () => {
    const a = addCustomBaseLayer({ name: 'A', url: 'https://e.org/a/{z}/{x}/{y}' })
    addCustomBaseLayer({ name: 'B', url: 'https://e.org/b/{z}/{x}/{y}' })
    removeCustomBaseLayer(a.id)
    expect(getCustomBaseLayers().map((l) => l.name)).toEqual(['B'])
  })
})
