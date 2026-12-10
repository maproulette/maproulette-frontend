import { useSuspenseQuery } from '@tanstack/react-query'
import { Map as MapIcon } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { taskTilesUrl } from '@/api/urls'
import { imageryStyleOptions } from '@/components/Map/imagery'
import { MapControls } from '@/components/Map/MapControls'
import { MapGL } from '@/components/Map/MapGL'
import { ScaleBar } from '@/components/Map/ScaleBar'
import { StatusLegend } from '@/components/Map/StatusLegend'
import { ClusterToggle } from '@/components/Map/TaskMarkers/ClusterToggle'
import { type MarkerStyle, statusPinIcon } from '@/components/Map/TaskMarkers/markerStyle'
import { TaskMarkersLayer } from '@/components/Map/TaskMarkers/TaskMarkersLayer'
import { isTaskEligibleForBundle } from '@/components/Map/TaskMarkers/utils'
import { useInitialMapStyle } from '@/components/Map/useInitialMapStyle'
import { useTaskBundleContext } from '@/components/Pages/TaskEditPage/contexts/TaskBundleContext'
import {
  EDITABLE_STATUSES,
  useTaskContext,
} from '@/components/Pages/TaskEditPage/contexts/TaskContext'
import { useTaskFeatureContext } from '@/components/Pages/TaskEditPage/contexts/TaskFeatureContext'
import { useTaskMapContext } from '@/components/Pages/TaskEditPage/contexts/TaskMapContext'
import { MapLoadingIndicator } from '@/components/shared/MapLoadingIndicator'
import { Button } from '@/components/ui/Button'
import { DisabledTooltip } from '@/components/ui/DisabledTooltip'
import { useAuthContext } from '@/contexts/AuthContext'
import { useIsDesktopLayoutContext } from '@/contexts/LayoutContext'
import { useMapToggle } from '@/contexts/MapToggleContext'
import { useIntl } from '@/i18n'
import { isChangeFileTask } from '@/lib/cooperativeWork'
import { withBindingHint } from '@/lib/keyboardShortcuts'
import type { TaskMarker } from '@/types/Task'
import { useChallengeContext } from './contexts/ChallengeContext'
import { useEditorContext } from './contexts/EditorContext'
import { ClearBundleDialog } from './TaskMap/ClearBundleDialog'
import { LassoLayer } from './TaskMap/LassoLayer'
import { MultiTaskPanel } from './TaskMap/MultiTaskPanel'
import { useTaskEditMapContext } from './TaskMap/TaskEditMapContext'
import { TaskGeometryLayer } from './TaskMap/TaskGeometryLayer'
import { TaskMapSettings, useTaskMapSettingsModified } from './TaskMap/TaskMapSettings'
import { useLassoBundleSync } from './TaskMap/useLassoBundleSync'
import { useMapControlButtons } from './TaskMap/useMapControlButtons'
import { useMapNavigation } from './TaskMap/useMapNavigation'
import { useMarkerVisibility } from './TaskMap/useMarkerVisibility'
import { useTaskMapHighlights } from './TaskMap/useTaskMapHighlights'
import { MAP_BINDINGS, useTaskMapShortcuts } from './TaskMap/useTaskMapShortcuts'

const exploreTileUrl = taskTilesUrl({ global: true })

const OsmIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="10" cy="10" r="6" />
    <path d="m21 21-5.35-5.35" />
    <path d="M7 10h6M10 7v6" strokeWidth="1.5" opacity="0.6" />
  </svg>
)

export const TaskMap = () => {
  const { t } = useIntl()
  const isDesktop = useIsDesktopLayoutContext()
  const { setShowMap } = useMapToggle()
  const mapId = useId()
  const exploreSourceId = useId()
  const exploreCirclesLayerId = useId()
  const { bundleEditsDisabled } = useTaskBundleContext()
  const { task, isLocked } = useTaskContext()
  const isChangeFile = isChangeFileTask(task)
  const { challenge } = useChallengeContext()
  const { user } = useAuthContext()
  const { data: imageryStyle } = useSuspenseQuery(imageryStyleOptions(challenge.imagery))
  const mapStyle = useInitialMapStyle({ id: challenge.id, style: imageryStyle })

  const { openIdEditor, idEditorMounted, idUnsavedCount, activeView, idViewportRef } =
    useEditorContext()
  const prevActiveView = useRef(activeView)
  const isEditableStatus = EDITABLE_STATUSES.includes(task.status ?? 0)
  const { markersHidden, drawingMode, setSelectedMarker, triggerEmptyClick, cancelDrawing } =
    useTaskMapContext()
  const { focusedFeature, clearFocusedFeature } = useTaskFeatureContext()

  const {
    mapRef,
    mapLoaded,
    setMapLoaded,
    markers,
    markersById,
    isLoadingMarkers,
    isClustered,
    setIsClustered,
    initialBoundsApplied,
    showExploreLayer,
  } = useTaskEditMapContext()

  const highlighted = useTaskMapHighlights(markersById)

  const markerStyle = useCallback(
    (marker: TaskMarker): MarkerStyle => ({
      icon: statusPinIcon(marker),
      opacity: isTaskEligibleForBundle(marker, task.bundleId ?? null, user?.id ?? null) ? 1 : 0.4,
      size: 1,
    }),
    [task.bundleId, user?.id]
  )

  const selectTask = useCallback(
    (marker: TaskMarker) => setSelectedMarker(marker.id === task.id ? null : marker),
    [setSelectedMarker, task.id]
  )

  const clearSelection = useCallback(() => {
    setSelectedMarker(null)
    triggerEmptyClick()
  }, [setSelectedMarker, triggerEmptyClick])

  useEffect(() => {
    const wasId = prevActiveView.current === 'id'
    prevActiveView.current = activeView
    if (wasId && activeView === 'map' && idViewportRef.current && mapRef.current) {
      const { lat, lng, zoom } = idViewportRef.current
      mapRef.current.jumpTo({ center: [lng, lat], zoom })
    }
  }, [activeView, idViewportRef, mapRef])

  useMarkerVisibility()
  useLassoBundleSync()

  // Exposes the underlying maplibre map so e2e tests (run via `vite --mode
  // test`, see playwright.config.ts) can project marker lng/lat to precise
  // screen coordinates for lasso-drag interactions. Never present outside
  // that mode, so this has no effect in dev or production builds.
  useEffect(() => {
    if (import.meta.env.MODE !== 'test' || !mapLoaded || !mapRef.current) return
    ;(window as unknown as { __e2eMap?: maplibregl.Map }).__e2eMap = mapRef.current.getMap()
  }, [mapLoaded, mapRef])

  const { handleCenterToTask } = useMapNavigation(mapLoaded, markersById)

  useTaskMapShortcuts(handleCenterToTask)

  const mapControlButtons = useMapControlButtons(mapLoaded, handleCenterToTask)
  const settingsModified = useTaskMapSettingsModified()

  const [initialViewState] = useState(() => {
    const [lng, lat] = task.location.coordinates
    return { longitude: lng, latitude: lat, zoom: 15 }
  })

  return (
    <div className="relative h-full w-full">
      <div
        className="absolute inset-0 transition-opacity duration-150"
        style={{ opacity: initialBoundsApplied ? 1 : 0 }}
      >
        <MapGL
          id={mapId}
          ref={mapRef}
          hash
          initialViewState={initialViewState}
          mapStyle={mapStyle}
          onLoad={() => setMapLoaded(true)}
          cursor={drawingMode ? 'crosshair' : undefined}
        >
          {showExploreLayer && (
            <Source
              key={exploreTileUrl}
              id={exploreSourceId}
              type="vector"
              tiles={[exploreTileUrl]}
              maxzoom={12}
            >
              <Layer
                id={exploreCirclesLayerId}
                type="circle"
                source-layer="default"
                filter={['==', ['get', 'group_type'], 0]}
                paint={{
                  'circle-radius': 3,
                  'circle-color': '#94a3b8',
                  'circle-opacity': 0.6,
                  'circle-stroke-width': 1,
                  'circle-stroke-color': '#0f172a',
                  'circle-stroke-opacity': 0.4,
                }}
              />
            </Source>
          )}

          <TaskGeometryLayer />

          {!markersHidden && (
            <TaskMarkersLayer
              markers={markers}
              cluster={isClustered}
              markerStyle={markerStyle}
              highlighted={highlighted}
              interactive={!drawingMode}
              onSelectTask={selectTask}
              onEmptyClick={clearSelection}
            />
          )}

          <LassoLayer />
        </MapGL>
      </div>

      <div className="absolute bottom-2 left-2 z-10 flex items-end gap-2">
        <StatusLegend showPriority={challenge.prioritized} />
        <ScaleBar mapRef={mapRef} mapLoaded={mapLoaded} />
      </div>

      <MapLoadingIndicator isLoading={isLoadingMarkers || !initialBoundsApplied} centered />

      {/* Top-left inline controls: cluster toggle + multi-task panel + iD Editor */}
      <div className="absolute top-2 left-2 z-10 flex items-start gap-2">
        <div className="flex flex-col items-start gap-2">
          <ClusterToggle clusteringEnabled={isClustered} onToggle={setIsClustered} inline />
          {!isDesktop && (
            <Button
              variant="outline"
              onClick={() => setShowMap(false)}
              className="h-10 gap-2 border-line bg-popover shadow-md"
            >
              <MapIcon className="size-4" />
              {t({ id: 'browsedChallengePage.footer.hideMap', defaultMessage: 'Hide Map' })}
            </Button>
          )}
        </div>
        {isLocked && !bundleEditsDisabled && isEditableStatus && <MultiTaskPanel />}
        {isLocked && (
          <DisabledTooltip
            show={isChangeFile}
            message={t({
              id: 'taskEditPage.taskActions.editorButton.changeFileJosmOnly',
              defaultMessage: "This task's changes can only be opened in JOSM",
            })}
            side="bottom"
          >
            <button
              type="button"
              onClick={openIdEditor}
              disabled={isChangeFile}
              className="relative flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 font-medium text-primary-fg text-sm shadow-md transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary"
              title={
                isChangeFile
                  ? undefined
                  : t({
                      id: 'taskEditPage.taskMap.editInId',
                      defaultMessage: 'Edit in iD (inline)',
                    })
              }
            >
              <OsmIcon className="h-4 w-4" />
              {t({ id: 'taskEditPage.taskMap.editInIdShort', defaultMessage: 'Edit in iD' })}
              {idEditorMounted && (
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  {idUnsavedCount > 0 && (
                    <span className="rounded-full bg-mango-500 px-1.5 py-0.5 font-bold text-[10px] text-black leading-none">
                      {idUnsavedCount}
                    </span>
                  )}
                </span>
              )}
            </button>
          </DisabledTooltip>
        )}
      </div>

      {/* Drawing mode and single-feature indicators */}
      <div className="-translate-x-1/2 absolute top-14 left-1/2 z-10 flex flex-col items-center gap-2">
        {drawingMode && (
          <div className="flex items-center gap-2 rounded-lg border border-line bg-popover px-3 py-1.5 text-fg text-sm shadow-md">
            {t({
              id: 'taskEditPage.taskMap.lassoHint',
              defaultMessage: 'Drag on the map to select tasks',
            })}
            <button
              type="button"
              onClick={cancelDrawing}
              title={withBindingHint(
                t({ id: 'common.cancel', defaultMessage: 'Cancel' }),
                MAP_BINDINGS.cancel
              )}
              className="font-medium text-highlight underline-offset-2 hover:underline"
            >
              {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
            </button>
          </div>
        )}
        {focusedFeature && (
          <div className="flex items-center gap-2 rounded-lg border border-line bg-popover px-3 py-1.5 text-fg text-sm shadow-md">
            {t({
              id: 'taskEditPage.taskMap.focusedFeatureHint',
              defaultMessage: 'Showing one feature of this task',
            })}
            <button
              type="button"
              onClick={clearFocusedFeature}
              className="font-medium text-highlight underline-offset-2 hover:underline"
            >
              {t({ id: 'taskEditPage.taskMap.showAllFeatures', defaultMessage: 'Show all' })}
            </button>
          </div>
        )}
      </div>

      <MapControls
        map={mapRef}
        mapLoaded={mapLoaded}
        zoomBindings={{ zoomIn: MAP_BINDINGS.zoomIn, zoomOut: MAP_BINDINGS.zoomOut }}
        showZoom={true}
        showLayers={true}
        recommendedStyle={imageryStyle}
        customButtons={mapControlButtons}
        settings={<TaskMapSettings />}
        settingsModified={settingsModified}
      />

      <ClearBundleDialog />
    </div>
  )
}
