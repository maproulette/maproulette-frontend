import type { AreaGeometry } from '@/api/nominatim'
import { lngWidth, unwrap } from '@/lib/bbox'
import type { SavedArea } from '@/lib/overpassArea'
import type { SearchArea } from '@/lib/overpassQuery'
import type { Bbox2D } from '@/types/Map'

/** What the user has picked as the area to search. */
export type AreaChoice =
  | { kind: 'view' }
  | { kind: 'box'; bbox: Bbox2D }
  | {
      kind: 'place'
      name: string
      bbox: Bbox2D
      place: NonNullable<SearchArea['place']>
      /// null if Nominatim has no geometry for this place; undefined if it hasn't been fetched yet
      geometry?: AreaGeometry | null
    }

export const toSearchArea = (choice: AreaChoice, view: Bbox2D): SearchArea => {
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

export const bboxPolygon = (box: Bbox2D): GeoJSON.Polygon => {
  const [w, s, e, n] = unwrap(box) // so a box across the antimeridian is drawn the short way around
  return {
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
  }
}

/** In square degrees */
export const bboxArea = (box: Bbox2D) => lngWidth(box) * (box[3] - box[1])
