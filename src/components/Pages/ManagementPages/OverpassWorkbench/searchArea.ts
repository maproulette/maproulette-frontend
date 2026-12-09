import type { AreaGeometry } from '@/api/nominatim'
import type { SavedArea } from '@/lib/overpassArea'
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
      /// null if Nominatim has no geometry for this place; undefined if it hasn't been fetched yet
      geometry?: AreaGeometry | null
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

export const toSavedArea = (choice: AreaChoice, searched: SearchArea): SavedArea =>
  choice.kind === 'place'
    ? { bbox: choice.bbox, place: { ...choice.place, name: choice.name } }
    : { bbox: searched.bbox }

export const fromSavedArea = ({ bbox, place }: SavedArea): AreaChoice =>
  place
    ? {
        kind: 'place',
        name: place.name,
        bbox,
        place: { type: place.type, id: place.id },
      }
    : { kind: 'box', bbox }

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
