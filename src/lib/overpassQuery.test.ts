import { describe, expect, it } from 'vitest'
import {
  outputMode,
  placeholders,
  prepareQuery,
  type SearchArea,
  setOutputMode,
} from './overpassQuery'

const bbox: SearchArea = { bbox: [-95.5, 37.6, -95.4, 37.7] }
const place: SearchArea = { ...bbox, place: { type: 'relation', id: 148838 } }
// in Overpass's order: south, west, north, east
const filled = '37.600000,-95.500000,37.700000,-95.400000'

describe('prepareQuery', () => {
  it('adds [out:json] to an existing settings statement', () => {
    expect(prepareQuery('[timeout:25];\nnode[amenity=cafe];\nout;', bbox)).toBe(
      '[out:json][timeout:25];\nnode[amenity=cafe];\nout;'
    )
  })

  it('adds a settings statement on the first line when there is none', () => {
    expect(prepareQuery('node[amenity=cafe];\nout;', bbox)).toBe(
      '[out:json];node[amenity=cafe];\nout;'
    )
  })

  it('looks past leading comments for the settings statement', () => {
    expect(prepareQuery('// cafes\n[timeout:25];\nnode;out;', bbox)).toBe(
      '// cafes\n[out:json][timeout:25];\nnode;out;'
    )
  })

  it('leaves [out:json] alone and rejects other formats', () => {
    expect(prepareQuery('[out:json];node;out;', bbox)).toBe('[out:json];node;out;')
    expect(() => prepareQuery('[out:xml][timeout:25];node;out;', bbox)).toThrow('outputFormat')
  })

  it('fills in {{bbox}}', () => {
    expect(prepareQuery('[out:json];node({{bbox}});out;', bbox)).toBe(
      `[out:json];node(${filled});out;`
    )
  })

  it('fills in {{area}} with the bbox when there is no place', () => {
    expect(prepareQuery('[out:json];node({{area}});out;', bbox)).toBe(
      `[out:json];node(${filled});out;`
    )
  })

  // Challenges store the prepared query, and run it again when their tasks are updated.
  it('leaves a prepared query as it is', () => {
    const prepared = prepareQuery('[timeout:25];\nnode[shop]({{area}});\nout;', place)
    expect(prepareQuery(prepared, bbox)).toBe(prepared)
  })

  it('looks up the area of a place after the settings, on the same line', () => {
    expect(prepareQuery('[timeout:25];\nnode[shop]({{area}});\nout;', place)).toBe(
      '[out:json][timeout:25];rel(id:148838)->.mr_place;.mr_place map_to_area->.mr_area;\nnode[shop](area.mr_area);\nout;'
    )
    expect(prepareQuery('node({{area}});out;', place)).toBe(
      '[out:json];rel(id:148838)->.mr_place;.mr_place map_to_area->.mr_area;node(area.mr_area);out;'
    )
  })

  it("doesn't look up the area when only {{bbox}} is used", () => {
    expect(prepareQuery('node({{bbox}});out;', place)).toBe(`[out:json];node(${filled});out;`)
  })

  it('rejects other placeholders, but not ones in comments', () => {
    expect(() => prepareQuery('{{geocodeArea:Paris}}->.a;node(area.a);out;', bbox)).toThrow(
      'placeholder'
    )
    expect(prepareQuery('// {{center}}\n[out:json];node;out;', bbox)).toBe(
      '// {{center}}\n[out:json];node;out;'
    )
  })
})

describe('placeholders', () => {
  it('ignores placeholders in comments', () => {
    expect(placeholders('node({{bbox}});out;')).toEqual(new Set(['bbox']))
    expect(placeholders('/* {{bbox}} */ node;out;')).toEqual(new Set())
  })
})

describe('output mode', () => {
  it('is center only when every out statement asks for center', () => {
    expect(outputMode('way[building];out center;')).toBe('center')
    expect(outputMode('way[building];out center;node;out;')).toBe('geometry')
    expect(outputMode('[out:json];way[building];out;')).toBe('geometry')
  })

  it('swaps geometry modifiers and keeps the rest', () => {
    const query = '[out:json];way[building];out body geom qt;\n.a out tags;'
    const center = setOutputMode(query, 'center')
    expect(center).toBe('[out:json];way[building];out body qt center;\n.a out tags center;')
    expect(outputMode(center)).toBe('center')
    expect(setOutputMode(center, 'geometry')).toBe(
      '[out:json];way[building];out body qt geom;\n.a out tags geom;'
    )
  })

  it('leaves out count, comments and strings alone', () => {
    const query = '// out here;\nway["name"="out;"];out count;'
    expect(setOutputMode(query, 'center')).toBe(query)
  })
})
