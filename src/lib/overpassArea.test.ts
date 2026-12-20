import { describe, expect, it } from 'vitest'
import type { Bbox2D } from '@/types/Map'
import { overpassMetadata, parseSavedArea, runnableQuery } from './overpassArea'

describe('parseSavedArea', () => {
  it('reads a box stored in Overpass order', () => {
    expect(parseSavedArea('{"bbox":[37.6,-95.5,37.7,-95.4]}')).toEqual({
      bbox: [-95.5, 37.6, -95.4, 37.7],
    })
  })

  it('reads a place with its name', () => {
    const place = { type: 'relation', id: 161950, name: 'Alabama' }
    expect(parseSavedArea(JSON.stringify({ bbox: [30, -88, 35, -85], place }))).toEqual({
      bbox: [-88, 30, -85, 35],
      place,
    })
  })

  it('is null when nothing is saved', () => {
    expect(parseSavedArea(undefined)).toBeNull()
  })

  it.each([
    ['not JSON', '{bbox'],
    ['a short bbox', '{"bbox":[1,2,3]}'],
    ['a place without a name', '{"bbox":[1,2,3,4],"place":{"type":"way","id":1}}'],
  ])('is null for %s', (_, value) => {
    expect(parseSavedArea(value)).toBeNull()
  })
})

describe('overpassMetadata', () => {
  it('saves the area next to the query, as JSON that reads back the same', () => {
    const area = { bbox: [-95.5, 37.6, -95.4, 37.7] as Bbox2D }
    const metadata = overpassMetadata('nwr[shop]({{bbox}});out;', area)
    const saved = metadata['maproulette.org/overpass_area'] ?? undefined
    expect(metadata['maproulette.org/overpass_query']).toBe('nwr[shop]({{bbox}});out;')
    expect(JSON.parse(saved ?? '').bbox).toEqual([37.6, -95.5, 37.7, -95.4])
    expect(parseSavedArea(saved)).toEqual(area)
  })

  it('deletes the area of a query with none', () => {
    expect(overpassMetadata('node(1);out;', null)['maproulette.org/overpass_area']).toBeNull()
  })
})

describe('runnableQuery', () => {
  const box = JSON.stringify({ bbox: [37.6, -95.5, 37.7, -95.4] })

  it('fills in the saved area', () => {
    expect(
      runnableQuery({
        'maproulette.org/overpass_query': 'nwr[shop]({{bbox}});out;',
        'maproulette.org/overpass_area': box,
      })
    ).toBe('[out:json];nwr[shop](37.600000,-95.500000,37.700000,-95.400000);out;')
  })

  it('leaves a query with no saved area as it is', () => {
    expect(runnableQuery({ 'maproulette.org/overpass_query': 'node(1);out;' })).toBe('node(1);out;')
  })

  it('leaves a query with placeholders it does not know as it is', () => {
    const query = 'nwr[shop]({{center}});out;'
    expect(
      runnableQuery({
        'maproulette.org/overpass_query': query,
        'maproulette.org/overpass_area': box,
      })
    ).toBe(query)
  })

  it('is undefined for a challenge with no query', () => {
    expect(runnableQuery({})).toBeUndefined()
  })
})
