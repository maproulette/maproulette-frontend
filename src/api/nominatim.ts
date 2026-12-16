import { queryOptions } from '@tanstack/react-query'

const NOMINATIM_BASE_URL =
  window.env.VITE_NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org'

type OsmType = 'node' | 'way' | 'relation'

export interface PlaceSuggestion {
  display_name: string
  place_id: string
  osm_type?: OsmType
  osm_id?: number
  class?: string
  type?: string
  importance?: number
  boundingbox?: string[]
}

export type AreaGeometry =
  | {
      type: 'Polygon'
      coordinates: number[][][]
    }
  | {
      type: 'MultiPolygon'
      coordinates: number[][][][]
    }

type Geometry = AreaGeometry | { type: 'Point' | 'LineString' | 'MultiLineString' }

export const isAreaGeometry = (geometry: Geometry | undefined): geometry is AreaGeometry =>
  geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon'

export interface PlaceDetail {
  display_name: string
  boundingbox?: string[]
  geojson?: Geometry
}

export interface ReverseGeocodeResult {
  address?: Record<string, string>
  display_name?: string
}

const fetchJSON = async <T>(path: string, params: Record<string, string>, signal?: AbortSignal) => {
  const response = await fetch(`${NOMINATIM_BASE_URL}${path}?${new URLSearchParams(params)}`, {
    signal,
  })
  if (!response.ok) throw new Error(`Nominatim error: ${response.status} ${response.statusText}`)
  return (await response.json()) as T
}

const searchWithGeometry = (query: string, signal?: AbortSignal) =>
  fetchJSON<Array<PlaceSuggestion & { geojson?: Geometry }>>(
    '/search',
    {
      format: 'json',
      q: query,
      limit: '20',
      addressdetails: '1',
      polygon_geojson: '1',
      polygon_threshold: '0.1',
    },
    signal
  )

/**
 * Places matching the query that are areas, since only an area can bound an
 * Overpass search. Nominatim can't filter by geometry type, so
 * this asks for (heavily simplified) geometries and filters them here.
 */
export const searchAreas = async (
  query: string,
  signal?: AbortSignal
): Promise<PlaceSuggestion[]> => {
  const places = await searchWithGeometry(query, signal)
  return places
    .filter((place) => isAreaGeometry(place.geojson))
    .slice(0, 8)
    .map(({ geojson: _, ...place }) => place)
}

const COORDINATES_PATTERN = /^\s*(-?\d+(?:\.\d+)?)\s*(?:,|\s)\s*(-?\d+(?:\.\d+)?)\s*$/

export const parseCoordinates = (query: string): { latitude: number; longitude: number } | null => {
  const match = COORDINATES_PATTERN.exec(query)
  if (!match) return null
  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  return { latitude, longitude }
}

const SETTLEMENT_ZOOM = 13

export const searchPlaces = async (
  query: string,
  signal?: AbortSignal
): Promise<PlaceSuggestion[]> => {
  const coordinates = parseCoordinates(query)
  if (coordinates) {
    const place = await fetchJSON<Partial<PlaceSuggestion> & { error?: string }>(
      '/reverse',
      {
        format: 'json',
        zoom: String(SETTLEMENT_ZOOM),
        lat: String(coordinates.latitude),
        lon: String(coordinates.longitude),
      },
      signal
    )
    return place.error || place.place_id === undefined || place.display_name === undefined
      ? []
      : [{ ...place, place_id: place.place_id, display_name: place.display_name }]
  }

  const places = await searchWithGeometry(query, signal)
  return places
    .filter((place) => isAreaGeometry(place.geojson) || place.class === 'place')
    .slice(0, 8)
    .map(({ geojson: _, ...place }) => place)
}

export const lookupPlace = async (
  osmId: string,
  signal?: AbortSignal
): Promise<PlaceDetail | null> => {
  const places = await fetchJSON<PlaceDetail[]>(
    '/lookup',
    { osm_ids: osmId, polygon_geojson: '1', format: 'jsonv2' },
    signal
  )
  return places[0] ?? null
}

/** A way's or relation's outline, or null if Nominatim's geometry for it isn't an area. */
export const placeOutlineOptions = (place: { type: 'way' | 'relation'; id: number } | undefined) =>
  queryOptions({
    queryKey: ['nominatim', 'outline', place?.type, place?.id],
    queryFn: async ({ signal }) => {
      if (!place) throw new Error('No place to look up')
      const detail = await lookupPlace(`${place.type === 'way' ? 'W' : 'R'}${place.id}`, signal)
      return isAreaGeometry(detail?.geojson) ? detail.geojson : null
    },
    enabled: !!place,
    staleTime: Number.POSITIVE_INFINITY,
  })

export const reverseGeocode = (
  latitude: number,
  longitude: number,
  zoom: number,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult> =>
  fetchJSON(
    '/reverse',
    { format: 'json', zoom: String(zoom), lat: String(latitude), lon: String(longitude) },
    signal
  )
