import type { FeatureCollection, Geometry } from 'geojson'
import type { MapLayerMouseEvent, Map as MaplibreMap } from 'maplibre-gl'
import { useId, useMemo, useState } from 'react'
import { Layer, type MapRef, Source } from 'react-map-gl/maplibre'
import { FeatureLayers, featureLayerIds } from '@/components/Map/FeatureLayers'
import { FeaturePopup } from '@/components/Map/FeaturePopup'
import { MapControls } from '@/components/Map/MapControls'
import { MapGL } from '@/components/Map/MapGL'
import { getCurrentMapStyle } from '@/components/Map/mapStyles'
import { ScaleBar } from '@/components/Map/ScaleBar'
import { useIntl } from '@/i18n'
import type { Bbox } from '@/lib/overpassQuery'
import type { TaskFeature } from '@/lib/overpassTasks'
import { AREA_COLOR, SearchAreaBar } from './SearchAreaBar'
import { type AreaChoice, bboxPolygon } from './searchArea'
import 'maplibre-gl/dist/maplibre-gl.css'

export interface PopupTarget {
  key: string
  lngLat: [number, number]
}

export type LngLatBounds = [number, number, number, number]

interface ResultsMapProps {
  mapRef: React.RefObject<MapRef | null>
  initialBounds?: LngLatBounds
  tasks: TaskFeature[]
  area: AreaChoice
  setArea: (area: AreaChoice) => void
  /** The map view searched by the last run, if it searched the view. */
  searchedView: Bbox | null
  areaTooLarge: boolean
  popup: PopupTarget | null
  setPopup: (popup: PopupTarget | null) => void
  // A reused map fires load before mapRef is set, so these take the map
  onLoad: (map: MaplibreMap) => void
  onMoveEnd: (map: MaplibreMap) => void
}

export const ResultsMap = ({
  mapRef,
  initialBounds,
  tasks,
  area,
  setArea,
  searchedView,
  areaTooLarge,
  popup,
  setPopup,
  onLoad,
  onMoveEnd,
}: ResultsMapProps) => {
  const { t } = useIntl()
  const prefix = useId().replace(/:/g, '-')
  const ids = {
    area: `${prefix}-area`,
    results: `${prefix}-results`,
  }
  const [loaded, setLoaded] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [drawing, setDrawing] = useState(false)

  // MapLibre only keeps numeric feature ids, so the task key rides along as a property.
  const data = useMemo<FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: tasks.map((t) => ({ ...t, properties: { key: t.id } })),
    }),
    [tasks]
  )
  const popupTask = useMemo(() => tasks.find((t) => t.id === popup?.key), [tasks, popup])

  const areaShape = useMemo<FeatureCollection | null>(() => {
    const geometry: Geometry | null =
      area.kind === 'box'
        ? bboxPolygon(area.bbox)
        : area.kind === 'place'
          ? area.geometry === undefined
            ? null
            : (area.geometry ?? bboxPolygon(area.bbox))
          : searchedView && bboxPolygon(searchedView)
    if (!geometry) return null
    return {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: { searched: area.kind === 'view' }, geometry }],
    }
  }, [area, searchedView])

  const handleClick = (e: MapLayerMouseEvent) => {
    if (drawing) return
    const key = e.features?.[0]?.properties?.key as string | undefined
    setPopup(key ? { key, lngLat: [e.lngLat.lng, e.lngLat.lat] } : null)
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-line">
      <MapGL
        ref={mapRef}
        hash
        initialViewState={
          initialBounds
            ? { bounds: initialBounds, fitBoundsOptions: { padding: 40 } }
            : { longitude: 0, latitude: 20, zoom: 1.5 }
        }
        mapStyle={getCurrentMapStyle()}
        style={{ width: '100%', height: '100%' }}
        onLoad={(e) => {
          setLoaded(true)
          onLoad(e.target)
        }}
        onMoveEnd={(e) => onMoveEnd(e.target)}
        interactiveLayerIds={featureLayerIds(ids.results)}
        onClick={handleClick}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        cursor={drawing ? 'crosshair' : hovering ? 'pointer' : 'grab'}
        dragRotate={false}
        touchPitch={false}
      >
        {areaShape && (
          <Source id={ids.area} type="geojson" data={areaShape}>
            <Layer
              id={`${ids.area}-fill`}
              type="fill"
              filter={['!', ['get', 'searched']]}
              paint={{ 'fill-color': AREA_COLOR, 'fill-opacity': 0.08 }}
            />
            {/* The view the last run searched is only a reminder, so it's dashed. */}
            <Layer
              id={`${ids.area}-line`}
              type="line"
              filter={['!', ['get', 'searched']]}
              paint={{ 'line-color': AREA_COLOR, 'line-width': 2, 'line-opacity': 0.8 }}
            />
            <Layer
              id={`${ids.area}-searched`}
              type="line"
              filter={['get', 'searched']}
              paint={{
                'line-color': AREA_COLOR,
                'line-width': 2,
                'line-opacity': 0.8,
                'line-dasharray': [3, 2],
              }}
            />
          </Source>
        )}
        <FeatureLayers id={ids.results} data={data} selected={popup?.key} />
        {popup && popupTask && (
          <FeaturePopup feature={popupTask} lngLat={popup.lngLat} onClose={() => setPopup(null)} />
        )}
      </MapGL>

      <SearchAreaBar
        map={mapRef}
        mapLoaded={loaded}
        area={area}
        setArea={setArea}
        drawing={drawing}
        setDrawing={setDrawing}
      />

      {areaTooLarge && (
        <p className="absolute top-14 left-2 z-10 max-w-[calc(100%-4rem)] rounded-lg border border-warning/40 bg-popover px-2.5 py-1.5 text-warning text-xs shadow-md">
          {t({
            id: 'overpassWorkbench.area.tooLarge',
            defaultMessage: 'This area is very large, so the query may time out.',
          })}
        </p>
      )}

      <MapControls map={mapRef} mapLoaded={loaded} showZoom />

      <div className="pointer-events-none absolute bottom-2 left-2 z-10">
        <ScaleBar mapRef={mapRef} mapLoaded={loaded} />
      </div>
    </div>
  )
}
