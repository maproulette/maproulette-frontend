import { z } from 'zod'
import type { TranslateFn } from '@/i18n'
import type { Bbox2D } from '@/types/Map'
import { OVERPASS_AREA_KEY, OVERPASS_QUERY_KEY } from './challengeV3'
import { prepareQuery, QueryError, type SearchArea } from './overpassQuery'

// The box is stored in Overpass's order, [south, west, north, east]
const savedArea = z.object({
  bbox: z
    .tuple([z.number(), z.number(), z.number(), z.number()])
    .transform(([south, west, north, east]): Bbox2D => [west, south, east, north]),
  place: z
    .object({ type: z.enum(['way', 'relation']), id: z.number(), name: z.string() })
    .optional(),
})

/** The area placeholder for an Overpass challenge's query */
export type SavedArea = z.infer<typeof savedArea> & SearchArea

/** Parse the saved area value. Returns null if there is none (e.g. queries that don't use the placeholder) */
export const parseSavedArea = (value: string | undefined): SavedArea | null => {
  if (!value) return null
  try {
    return savedArea.parse(JSON.parse(value))
  } catch {
    return null
  }
}

const storedArea = ({ bbox: [west, south, east, north], place }: SavedArea) =>
  JSON.stringify({ bbox: [south, west, north, east], place })

export const overpassMetadata = (query: string, area: SavedArea | null) => ({
  [OVERPASS_QUERY_KEY]: query,
  [OVERPASS_AREA_KEY]: area && storedArea(area),
})

/**
 * Build a runnable version of the challenge's Overpass query, with its placeholders filled in.
 */
export const runnableQuery = (metadata: Record<string, string>): string | undefined => {
  const query = metadata[OVERPASS_QUERY_KEY]
  const area = parseSavedArea(metadata[OVERPASS_AREA_KEY])
  if (!query || !area) return query
  try {
    return prepareQuery(query, area)
  } catch (error) {
    if (error instanceof QueryError) return query
    throw error
  }
}

export const queryTooLong = (t: TranslateFn) =>
  t({
    id: 'overpassArea.queryTooLong',
    defaultMessage: 'The Overpass query is too long; shorten it to less than 64 KB.',
  })
