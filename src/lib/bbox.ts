import { coordAll } from '@turf/meta'
import type { GeoJSON } from 'geojson'
import type { Bbox2D } from '@/types/Map'

// Boxes here follow GeoJSON (RFC 7946, 5.2): longitudes are in -180 to 180,
// and a box that crosses the antimeridian has west > east. A box that spans
// all longitudes is [-180, south, 180, north].

/** Anything with MapLibre's LngLatBounds getters, e.g. `map.getBounds()` */
interface View {
  getWest(): number
  getSouth(): number
  getEast(): number
  getNorth(): number
}

const wrapLng = (lng: number) => lng - 360 * Math.floor((lng + 180) / 360)

const clampLat = (lat: number) => Math.max(-90, Math.min(90, lat))

export const crossesAntimeridian = ([west, , east]: Bbox2D): boolean => west > east

export const spansAllLongitudes = ([west, , east]: Bbox2D): boolean => west === -180 && east === 180

/** Degrees of longitude the box covers */
export const lngWidth = ([west, , east]: Bbox2D): number =>
  west > east ? east - west + 360 : east - west

/**
 * A map's view as a box. MapLibre's longitudes go past +-180 once the map is
 * panned across the antimeridian, so they're wrapped.
 */
export const fromView = (view: View): Bbox2D => {
  const south = clampLat(view.getSouth())
  const north = clampLat(view.getNorth())
  const width = view.getEast() - view.getWest()
  if (width >= 360) return [-180, south, 180, north]
  const west = wrapLng(view.getWest())
  const east = west + width > 180 ? west + width - 360 : west + width
  return [west, south, east, north]
}

/**
 * Returns a bbox that is guaranteed to have west < east, by adding 360 to
 * its east value if it crossed the antimeridian. This is what MapLibre's
 * fitBounds needs to fit correctly.
 */
export const unwrap = (box: Bbox2D): Bbox2D =>
  crossesAntimeridian(box) ? [box[0], box[1], box[2] + 360, box[3]] : box

export const center = (box: Bbox2D): [lng: number, lat: number] => [
  wrapLng(box[0] + lngWidth(box) / 2),
  (box[1] + box[3]) / 2,
]

// Splits a bbox that crosses the antimeridian into two that don't;
// leaves other bboxes alone.
const pieces = (box: Bbox2D): Bbox2D[] =>
  crossesAntimeridian(box)
    ? [
        [box[0], box[1], 180, box[3]],
        [-180, box[1], box[2], box[3]],
      ]
    : [box]

export const contains = (box: Bbox2D, [lng, lat]: [number, number]): boolean =>
  lat >= box[1] &&
  lat <= box[3] &&
  (crossesAntimeridian(box) ? lng >= box[0] || lng <= box[2] : lng >= box[0] && lng <= box[2])

/**
 * The smallest box around a set of points; may cross the antimeridian (unlike turf.bbox()).
 */
export const boundsOf = (points: [number, number][]): Bbox2D | null => {
  if (points.length === 0) return null
  const lngs = [
    ...new Set(points.map(([lng]) => (lng < -180 || lng > 180 ? wrapLng(lng) : lng))),
  ].sort((a, b) => a - b)
  const lats = points.map(([, lat]) => lat)
  const south = Math.min(...lats)
  const north = Math.max(...lats)

  // the box runs from the end of the widest gap between longitudes to its start
  let gapEnd = 0
  let widest = lngs[0] + 360 - lngs[lngs.length - 1]
  for (let i = 1; i < lngs.length; i++) {
    if (lngs[i] - lngs[i - 1] > widest) {
      widest = lngs[i] - lngs[i - 1]
      gapEnd = i
    }
  }
  return gapEnd === 0
    ? [lngs[0], south, lngs[lngs.length - 1], north]
    : [lngs[gapEnd], south, lngs[gapEnd - 1], north]
}

/** The smallest box around a GeoJSON object's coordinates (see `boundsOf`) */
export const bboxOf = (geojson: GeoJSON): Bbox2D | null =>
  boundsOf(coordAll(geojson) as [number, number][])

/**
 * Where two boxes overlap, or null if they don't. Boxes that only touch, and
 * boxes with no width or height, still count as overlapping. Two very wide
 * boxes can overlap in two places (by wrapping around the earth); in that
 * case this returns the smallest box around both overlaps.
 */
export const intersect = (a: Bbox2D, b: Bbox2D): Bbox2D | null => {
  const overlaps = pieces(a).flatMap((p) =>
    pieces(b).flatMap((q): Bbox2D[] => {
      const box: Bbox2D = [
        Math.max(p[0], q[0]),
        Math.max(p[1], q[1]),
        Math.min(p[2], q[2]),
        Math.min(p[3], q[3]),
      ]
      return box[0] <= box[2] && box[1] <= box[3] ? [box] : []
    })
  )
  if (overlaps.length === 0) return null
  if (overlaps.length === 1) return overlaps[0]
  return boundsOf(
    overlaps.flatMap(
      ([w, s, e, n]) =>
        [
          [w, s],
          [e, n],
        ] as [number, number][]
    )
  )
}

/**
 * Share of `area` the box covers, 0 to 1, in square degrees. An area with no
 * width or height counts as covered in that direction if the box reaches it.
 */
export const coverage = (box: Bbox2D, area: Bbox2D): number => {
  const width = lngWidth(area)
  const height = area[3] - area[1]
  let covered = 0
  for (const p of pieces(box)) {
    for (const q of pieces(area)) {
      const w = Math.min(p[2], q[2]) - Math.max(p[0], q[0])
      const h = Math.min(p[3], q[3]) - Math.max(p[1], q[1])
      if (w < 0 || h < 0) continue
      covered += (width > 0 ? w / width : 1) * (height > 0 ? h / height : 1)
    }
  }
  return Math.min(1, covered)
}

/** Whether two boxes are the same within `tolerance` degrees */
export const sameBbox = (a: Bbox2D, b: Bbox2D, tolerance = 0.0001): boolean =>
  a.every((value, i) => Math.abs(value - b[i]) < tolerance)
