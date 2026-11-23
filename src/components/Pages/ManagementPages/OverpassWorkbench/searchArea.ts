import type { AreaGeometry } from '@/api/nominatim'
import type { Bbox, SearchArea } from '@/lib/overpassQuery'

/** What the user has picked as the area to search. */
export type AreaChoice =
  | { kind: 'view' }
  | { kind: 'box'; bbox: Bbox }
  | {
      kind: 'place'
      name: string
      bbox: Bbox
      place: NonNullable<SearchArea['place']>
      geometry: AreaGeometry | null
    }

export const toSearchArea = (choice: AreaChoice, view: Bbox): SearchArea => {
  switch (choice.kind) {
    case 'view':
      return { bbox: view }
    case 'box':
      return { bbox: choice.bbox }
    case 'place':
      return { bbox: choice.bbox, place: choice.place }
  }
}

export const bboxPolygon = ([s, w, n, e]: Bbox): GeoJSON.Polygon => ({
  type: 'Polygon',
  coordinates: [
    [
      [w, s],
      [e, s],
      [e, n],
      [w, n],
      [w, s],
    ],
  ],
})

export const bboxArea = ([s, w, n, e]: Bbox) => (n - s) * (e - w)
