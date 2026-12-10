import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { FeatureCollection } from 'geojson'
import type { Map as MaplibreMap } from 'maplibre-gl'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import type { MapRef } from 'react-map-gl/maplibre'
import { type ChallengeV3, challengeTaskMarkersOptions } from '@/api/challenge'
import { FeatureLayers } from '@/components/Map/FeatureLayers'
import { imageryStyleOptions, templateProblem } from '@/components/Map/imagery'
import { MapControls } from '@/components/Map/MapControls'
import { MapGL } from '@/components/Map/MapGL'
import { useInitialMapStyle } from '@/components/Map/useInitialMapStyle'
import { MapLoadingIndicator } from '@/components/shared/MapLoadingIndicator'
import { useAuthContext } from '@/contexts/AuthContext'
import type { NewChallengeTasks } from '@/contexts/ChallengeFormContext'
import { formImagery } from '@/contexts/challengeSubmission'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useIntl } from '@/i18n'
import type { Bbox2D } from '@/types/Map'
import type { ChallengeFormValues } from './challengeFormSchema'
import 'maplibre-gl/dist/maplibre-gl.css'

const useChosenImagery = (): string | null => {
  const form = useFormContext<ChallengeFormValues>()
  const [imagerySource, imageryId, typedUrl] = form.watch([
    'imagerySource',
    'imageryId',
    'imageryUrl',
  ])
  // so a URL being typed doesn't reload the map on every key
  const imageryUrl = useDebouncedValue(typedUrl.trim(), 500)
  if (imagerySource === 'custom' && templateProblem(imageryUrl)) return null
  return formImagery({ imagerySource, imageryId, imageryUrl }) || null
}

export const ChallengePreviewMap = ({
  challenge,
  newTasks,
  area,
}: {
  challenge?: ChallengeV3
  newTasks?: NewChallengeTasks | null
  area: Bbox2D | null
}) => {
  const { t } = useIntl()
  const { user } = useAuthContext()
  const sourceId = useId().replace(/:/g, '-')
  const mapRef = useRef<MapRef | null>(null)
  const [map, setMap] = useState<MaplibreMap | null>(null)
  const imagery = useChosenImagery()
  const basemap = useInitialMapStyle(undefined, user)
  const { data: style, isPlaceholderData } = useQuery({
    ...imageryStyleOptions(imagery),
    enabled: imagery !== null,
    placeholderData: keepPreviousData,
  })
  const markers = useQuery({
    ...challengeTaskMarkersOptions(challenge?.id ?? 0),
    enabled: !!challenge,
  })

  const data = useMemo<FeatureCollection>(() => {
    if (newTasks) {
      const features = newTasks.kind === 'overpass' ? newTasks.tasks : newTasks.features
      return { type: 'FeatureCollection', features }
    }
    const points = [
      ...(markers.data?.markers ?? []),
      ...(markers.data?.overlaps ?? []).flatMap((o) => o.tasks),
    ]
    return {
      type: 'FeatureCollection',
      features: points.map((m) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [m.location.lng, m.location.lat] },
      })),
    }
  }, [newTasks, markers.data])

  // The form is hidden (zero size) while the wizard is on an earlier step, so
  // we wait to fit the map until it has a size
  const fittedArea = useRef<string | null>(null)
  const fit = () => {
    if (!map || !area || fittedArea.current === area.join()) return
    const container = map.getContainer()
    if (!container.clientWidth || !container.clientHeight) return
    fittedArea.current = area.join()
    map.fitBounds(area, { padding: 30, maxZoom: 17, duration: 0 })
  }
  useEffect(fit, [map, area])

  const shownStyle = (imagery !== null && style) || basemap
  const undrawable = imagery !== null && !isPlaceholderData && style === null

  return (
    <div className="relative h-64 overflow-hidden rounded-lg border border-line">
      <MapGL
        ref={mapRef}
        initialViewState={{ longitude: 0, latitude: 20, zoom: 1 }}
        mapStyle={shownStyle}
        style={{ width: '100%', height: '100%' }}
        onLoad={(e) => setMap(e.target)}
        onResize={fit}
        scrollZoom={false}
        dragRotate={false}
        touchPitch={false}
      >
        <FeatureLayers id={sourceId} data={data} />
      </MapGL>

      {undrawable && (
        <p className="absolute top-2 left-2 z-10 max-w-[calc(100%-4rem)] rounded-lg border border-line bg-popover px-2.5 py-1.5 text-fg-muted text-xs shadow-md">
          {t({
            id: 'manageChallengeNew.previewMap.undrawable',
            defaultMessage: "Can't preview this imagery",
          })}
        </p>
      )}

      <MapLoadingIndicator isLoading={markers.isLoading} centered />

      <MapControls map={mapRef} mapLoaded={!!map} showZoom showLayers={false} />
    </div>
  )
}
