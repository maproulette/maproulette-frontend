import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubFetch } from '@/test/stubFetch'
import { lookupPlace, parseCoordinates, searchAreas, searchPlaces } from './nominatim'

afterEach(() => {
  vi.unstubAllGlobals()
})

const NOMINATIM_BASE_URL =
  window.env.VITE_NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org'

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const requestedUrl = (fetchMock: ReturnType<typeof stubFetch>) =>
  new URL(fetchMock.mock.calls[0][0] as unknown as string)

const square = {
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ],
  ],
}

describe('nominatim', () => {
  it('searches the configured Nominatim server', async () => {
    const fetchMock = stubFetch(
      jsonResponse([{ display_name: 'Bonn', place_id: '1', geojson: square }])
    )

    expect(await searchAreas('Bonn & Köln')).toEqual([{ display_name: 'Bonn', place_id: '1' }])

    const url = requestedUrl(fetchMock)
    expect(`${url.origin}${url.pathname}`).toBe(`${NOMINATIM_BASE_URL}/search`)
    expect(url.searchParams.get('q')).toBe('Bonn & Köln')
    expect(url.searchParams.get('format')).toBe('json')
  })

  it('only returns places that are areas', async () => {
    stubFetch(
      jsonResponse([
        { display_name: 'Bonn', place_id: '1', geojson: square },
        { display_name: 'Bonner Talweg', place_id: '2', geojson: { type: 'LineString' } },
        { display_name: 'Bonn Hbf', place_id: '3', geojson: { type: 'Point' } },
        {
          display_name: 'Rhein-Sieg-Kreis',
          place_id: '4',
          geojson: { type: 'MultiPolygon', coordinates: [square.coordinates] },
        },
      ])
    )

    expect((await searchAreas('Bonn')).map((place) => place.place_id)).toEqual(['1', '4'])
  })

  it('searches for areas and settlements mapped as points', async () => {
    stubFetch(
      jsonResponse([
        { display_name: 'Datu Wasay', place_id: '1', class: 'place', geojson: { type: 'Point' } },
        {
          display_name: 'Kulaman - Kalamansig Road',
          place_id: '2',
          class: 'highway',
          geojson: { type: 'LineString' },
        },
        { display_name: 'Kalamansig', place_id: '3', class: 'boundary', geojson: square },
        {
          display_name: 'Datu Wasay Store',
          place_id: '4',
          class: 'shop',
          geojson: { type: 'Point' },
        },
      ])
    )

    const places = await searchPlaces('Datu Wasay')

    expect(places.map((place) => place.place_id)).toEqual(['1', '3'])
    expect(places[0]).not.toHaveProperty('geojson')
  })

  it('reverse geocodes coordinates to the surrounding settlement', async () => {
    const fetchMock = stubFetch(
      jsonResponse({
        place_id: 261640928,
        osm_type: 'node',
        osm_id: 8128024611,
        class: 'place',
        display_name: 'Datu Wasay, Kalamansig, Sultan Kudarat, Soccsksargen, 9808, Philippines',
        boundingbox: ['6.4688905', '6.5088905', '124.1965716', '124.2365716'],
      })
    )

    const places = await searchPlaces('6.4888905, 124.2165716')

    expect(places).toHaveLength(1)
    expect(places[0]).toMatchObject({ osm_type: 'node', osm_id: 8128024611 })
    const url = requestedUrl(fetchMock)
    expect(url.pathname).toBe('/reverse')
    expect(url.searchParams.get('lat')).toBe('6.4888905')
    expect(url.searchParams.get('lon')).toBe('124.2165716')
  })

  it('finds nothing at coordinates Nominatim cannot geocode', async () => {
    stubFetch(jsonResponse({ error: 'Unable to geocode' }))

    expect(await searchPlaces('0, -30')).toEqual([])
  })

  it.each([
    ['6.4888905, 124.2165716', { latitude: 6.4888905, longitude: 124.2165716 }],
    ['-33.86 151.21', { latitude: -33.86, longitude: 151.21 }],
    [' 52,13 ', { latitude: 52, longitude: 13 }],
  ])('parses %j as coordinates', (query, expected) => {
    expect(parseCoordinates(query)).toEqual(expected)
  })

  it.each(['Bonn', '91, 10', '10, 181', '6.48 124.21 7', 'Route 66'])(
    'does not parse %j as coordinates',
    (query) => {
      expect(parseCoordinates(query)).toBeNull()
    }
  )

  it('does not try to set a User-Agent header', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await searchAreas('Bonn')

    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('User-Agent')).toBe(false)
  })

  it('looks up a single place by its type-prefixed OSM id', async () => {
    const fetchMock = stubFetch(jsonResponse([{ display_name: 'Salt Lake City' }]))

    expect(await lookupPlace('R126461')).toEqual({ display_name: 'Salt Lake City' })

    const url = requestedUrl(fetchMock)
    expect(url.pathname).toBe('/lookup')
    expect(url.searchParams.get('osm_ids')).toBe('R126461')
    expect(url.searchParams.get('polygon_geojson')).toBe('1')
  })

  it('returns null when a lookup finds nothing', async () => {
    stubFetch(jsonResponse([]))

    expect(await lookupPlace('N1')).toBeNull()
  })

  it('throws when Nominatim responds with an error', async () => {
    stubFetch(new Response('slow down', { status: 429, statusText: 'Too Many Requests' }))

    await expect(searchAreas('Bonn')).rejects.toThrow('429')
  })
})
