import { describe, expect, it } from 'vitest'
import { buildTasks, type OverpassElement, toNdjson } from './overpassTasks'

const build = (elements: OverpassElement[]) => buildTasks({ elements })

const node = (id: number, tags?: Record<string, string>): OverpassElement => ({
  type: 'node',
  id,
  lat: id,
  lon: id,
  tags,
})

describe('buildTasks', () => {
  it('keys tasks by OSM element and uses tags as properties', () => {
    const { tasks, issues } = build([node(1, { amenity: 'cafe' })])
    expect(tasks).toEqual([
      {
        type: 'Feature',
        id: 'node/1',
        geometry: { type: 'Point', coordinates: [1, 1] },
        properties: { amenity: 'cafe' },
      },
    ])
    expect(issues).toEqual([])
  })

  it('makes center points from out center', () => {
    const { tasks } = build([
      { type: 'way', id: 7, center: { lat: 1, lon: 2 }, nodes: [1, 2], tags: { building: 'yes' } },
    ])
    expect(tasks[0].geometry).toEqual({ type: 'Point', coordinates: [2, 1] })
  })

  it('flags tagged elements without geometry', () => {
    const { tasks, issues } = build([
      { type: 'way', id: 7, nodes: [1, 2], tags: { highway: 'primary' } },
    ])
    expect(tasks).toEqual([])
    expect(issues).toContainEqual({ kind: 'noGeometry', ids: ['way/7'] })
    expect(issues).toContainEqual({ kind: 'empty' })
  })

  it('flags tagged way vertices and untagged features', () => {
    const { issues } = build([
      node(1),
      node(2, { highway: 'crossing' }),
      { type: 'way', id: 5, nodes: [1, 2], tags: { highway: 'primary' } },
      { type: 'way', id: 6, nodes: [1, 2] },
    ])
    expect(issues).toEqual([
      { kind: 'wayVertices', ids: ['node/2'] },
      { kind: 'untagged', ids: ['way/6'] },
    ])
  })

  it('flags properties the backend would reject', () => {
    const { issues } = build([node(1, { note: 'x'.repeat(70_000) })])
    expect(issues).toEqual([{ kind: 'propertiesTooLarge', ids: ['node/1'] }])
  })
})

describe('toNdjson', () => {
  it('writes one feature per line', () => {
    const { tasks } = build([node(1, { a: 'b' }), node(2, { c: 'd' })])
    const lines = toNdjson(tasks).split('\n')
    expect(lines).toHaveLength(3)
    expect(JSON.parse(lines[1]).id).toBe('node/2')
    expect(lines[2]).toBe('')
  })
})
