// Helpers for reading and rewriting Overpass QL text. These aren't a parser,
// just enough lexing (comments and strings) to make simple edits safely.

import type { Bbox2D } from '@/types/Map'

export type OutputMode = 'geometry' | 'center'

export class QueryError extends Error {
  readonly kind: 'outputFormat' | 'placeholder'
  readonly detail: string

  constructor(kind: QueryError['kind'], detail: string) {
    super(`${kind}: ${detail}`)
    this.kind = kind
    this.detail = detail
  }
}

/**
 * Blanks out comments (and, if `strings` is set, quoted strings) with spaces,
 * so that regexes run over the result can't match inside them. The result is
 * the same length as the query, so indices carry over to the original.
 */
const maskQuery = (query: string, { strings = true } = {}): string => {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ')
  return query.replace(/\/\/[^\n]*|\/\*[\s\S]*?(\*\/|$)|"(\\.|[^"\\])*"?|'(\\.|[^'\\])*'?/g, (m) =>
    strings || m.startsWith('/') ? blank(m) : m
  )
}

// Matches `out ...;` statements but not the `[out:json]` setting or names like `.out`.
const OUT_STATEMENT = /(?<![\w:[.])out\b([^;]*);/g
const GEOMETRY_MODIFIER = /^(geom(\([^)]*\))?|bb|center)$/

const outStatements = (query: string) =>
  [...maskQuery(query).matchAll(OUT_STATEMENT)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
    modifiers: m[1].trim().split(/\s+/).filter(Boolean),
  }))

/** 'center' when every `out` statement asks for center points. */
export const outputMode = (query: string): OutputMode => {
  const statements = outStatements(query)
  return statements.length > 0 && statements.every((s) => s.modifiers.includes('center'))
    ? 'center'
    : 'geometry'
}

/**
 * Rewrites every `out` statement to output center points, or full geometry.
 * `out count` statements are left alone, since they don't output elements.
 */
export const setOutputMode = (query: string, mode: OutputMode): string => {
  let result = query
  for (const s of outStatements(query).reverse()) {
    if (s.modifiers.includes('count')) continue
    const modifiers = [
      ...s.modifiers.filter((m) => !GEOMETRY_MODIFIER.test(m)),
      mode === 'center' ? 'center' : 'geom',
    ]
    result = `${result.slice(0, s.start)}out ${modifiers.join(' ')};${result.slice(s.end)}`
  }
  return result
}

const PLACEHOLDER = /\{\{\s*([^}]*?)\s*\}\}/g

/** Where a query searches: a bounding box, plus the OSM area it came from if it's a place. */
export interface SearchArea {
  bbox: Bbox2D
  place?: { type: 'way' | 'relation'; id: number }
}

/** Where each placeholder appears in the query, outside comments. */
export const placeholderSpans = (query: string) =>
  [...maskQuery(query, { strings: false }).matchAll(PLACEHOLDER)].map((m) => ({
    name: m[1],
    start: m.index,
    end: m.index + m[0].length,
  }))

export const placeholders = (query: string): Set<string> =>
  new Set(placeholderSpans(query).map((p) => p.name))

export const KNOWN_PLACEHOLDERS = ['area', 'bbox']

// Overpass's order. It reads west > east as a box across the antimeridian.
const formatBbox = ([west, south, east, north]: Bbox2D): string =>
  [south, west, north, east].map((n) => n.toFixed(6)).join(',')

// The set that holds the place's area, for queries that use {{area}}.
const AREA_SET = 'mr_area'

/**
 * Turns the query the user wrote into the one sent to Overpass:
 *
 * - `{{bbox}}` becomes the search area's bounding box.
 * - `{{area}}` goes in the same spot, as in `nwr[shop]({{area}})`. For a place
 *   it's the place's area, found with `map_to_area` in a statement added after
 *   the settings. Otherwise it's the bounding box too.
 * - `[out:json]` is added, since that's the only output format we can read.
 *
 * Everything added stays on the line where it's made, so line numbers in
 * Overpass's error messages still match the user's query.
 */
export const prepareQuery = (query: string, area: SearchArea): string => {
  const values: Record<string, string> = {
    bbox: formatBbox(area.bbox),
    area: area.place ? `area.${AREA_SET}` : formatBbox(area.bbox),
  }
  let result = ''
  let last = 0
  for (const p of placeholderSpans(query)) {
    if (!(p.name in values)) throw new QueryError('placeholder', query.slice(p.start, p.end))
    result += query.slice(last, p.start) + values[p.name]
    last = p.end
  }
  result += query.slice(last)

  const place = area.place
  // Reads the place into a named set, leaving the default set empty for the
  // user's first statement.
  const areaStatement =
    place && placeholders(query).has('area')
      ? `${place.type === 'way' ? 'way' : 'rel'}(id:${place.id})->.mr_place;.mr_place map_to_area->.${AREA_SET};`
      : ''

  const masked = maskQuery(result)
  const start = masked.search(/\S/)
  if (start === -1 || masked[start] !== '[') return `[out:json];${areaStatement}${result}`

  // The query opens with a settings statement, which runs to the first `;`.
  const end = masked.indexOf(';', start) + 1 || result.length
  const format = masked.slice(start, end).match(/\[\s*out\s*:\s*(\w+)/)
  if (format && format[1] !== 'json') throw new QueryError('outputFormat', format[1])
  return [
    result.slice(0, start),
    format ? '' : '[out:json]',
    result.slice(start, end),
    areaStatement,
    result.slice(end),
  ].join('')
}
