import turfBbox from '@turf/bbox'
import type { Feature, FeatureCollection } from 'geojson'
import { useEffect } from 'react'
import { Layer, type MapRef, Source, useMap } from 'react-map-gl/maplibre'

// The same colors task geometry uses elsewhere (TaskGeometrySource).
const COLOR = '#6366f1'
const HIGHLIGHT_COLOR = '#f59e0b'

const isType = (...types: string[]) =>
  ['in', ['geometry-type'], ['literal', types]] as unknown as boolean

/** The ids of the layers `FeatureLayers` adds, for `interactiveLayerIds`. */
export const featureLayerIds = (id: string) => [`${id}-fill`, `${id}-line`, `${id}-point`]

/**
 * Draws arbitrary GeoJSON features. The one whose `key` property is `selected`
 * is highlighted.
 */
export const FeatureLayers = ({
  id,
  data,
  selected,
}: {
  id: string
  data: FeatureCollection
  selected?: string
}) => {
  const [fill, line, point] = featureLayerIds(id)
  const isSelected = ['==', ['get', 'key'], selected ?? '']
  const color = ['case', isSelected, HIGHLIGHT_COLOR, COLOR] as unknown as string

  return (
    <Source id={id} type="geojson" data={data}>
      <Layer
        id={fill}
        type="fill"
        filter={isType('Polygon', 'MultiPolygon')}
        paint={{ 'fill-color': color, 'fill-opacity': 0.2 }}
      />
      <Layer
        id={line}
        type="line"
        filter={['!', isType('Point', 'MultiPoint')]}
        paint={{
          'line-color': color,
          'line-width': ['case', isSelected, 4, 2] as unknown as number,
        }}
      />
      <Layer
        id={point}
        type="circle"
        filter={isType('Point', 'MultiPoint')}
        paint={{
          'circle-color': color,
          'circle-radius': ['case', isSelected, 7, 5] as unknown as number,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        }}
      />
    </Source>
  )
}

/** Moves the map to show all of `features`. */
export const fitTo = (map: MapRef | undefined | null, features: Feature[], maxZoom = 17) => {
  if (!map || features.length === 0) return
  const [w, s, e, n] = turfBbox({ type: 'FeatureCollection', features })
  map.fitBounds(
    [
      [w, s],
      [e, n],
    ],
    { padding: 80, maxZoom, duration: 500 }
  )
}

// A reused map fires `load` before its ref is attached, so this gets the map
// from context.
export const FitToFeatures = ({ features }: { features: Feature[] }) => {
  const { current: map } = useMap()
  useEffect(() => fitTo(map, features), [map, features])
  return null
}
