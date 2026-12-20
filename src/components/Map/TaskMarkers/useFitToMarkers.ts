import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { isValidLocation } from '@/components/Map/TaskMarkers/utils'
import { boundsOf, unwrap } from '@/lib/bbox'
import type { Bbox2D } from '@/types/Map'
import type { TaskMarker } from '@/types/Task'

interface FitOptions {
  padding: number
  duration: number
  maxZoom?: number
  skipWhenUrlHasView?: boolean
}

export const markersBounds = (markers: TaskMarker[]): Bbox2D | null =>
  boundsOf(
    markers
      .filter(({ location }) => isValidLocation(location))
      .map(({ location }): [number, number] => [location.lng, location.lat])
  )

export const useFitToMarkers = (
  mapRef: React.RefObject<MapRef | null>,
  mapLoaded: boolean,
  markers: TaskMarker[],
  isLoading: boolean,
  { padding, duration, maxZoom = 16, skipWhenUrlHasView = false }: FitOptions
) => {
  const bounds = useMemo(() => markersBounds(markers), [markers])
  const [urlHadView] = useState(() => skipWhenUrlHasView && window.location.hash.length > 1)
  const fittedRef = useRef(urlHadView)

  useEffect(() => {
    if (fittedRef.current || !mapLoaded || isLoading || !bounds) return
    mapRef.current?.fitBounds(unwrap(bounds), { padding, duration, maxZoom })
    fittedRef.current = true
  }, [mapRef, mapLoaded, isLoading, bounds, padding, duration, maxZoom])

  const zoomToAll = useCallback(() => {
    if (bounds) mapRef.current?.fitBounds(unwrap(bounds), { padding, duration: 1000, maxZoom })
  }, [mapRef, bounds, padding, maxZoom])

  return { zoomToAll: bounds ? zoomToAll : null }
}
