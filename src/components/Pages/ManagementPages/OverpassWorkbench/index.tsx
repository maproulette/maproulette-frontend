import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { toast } from 'sonner'
import { placeOutlineOptions } from '@/api/nominatim'
import { whoamiOptions } from '@/api/user'
import { fitTo } from '@/components/Map/FeatureLayers'
import { Button } from '@/components/ui/Button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/Resizable'
import { Spinner } from '@/components/ui/Spinner'
import { useIsDesktopLayoutContext } from '@/contexts/LayoutContext'
import { useIntl } from '@/i18n'
import type { SavedArea } from '@/lib/overpassArea'
import { type Bbox, placeholders } from '@/lib/overpassQuery'
import { overpassUrl } from '@/lib/overpassServer'
import { isBlocking, type TaskFeature } from '@/lib/overpassTasks'
import { isQueryProblem, RunErrorCard } from './errors'
import { IssueList } from './IssueList'
import { PanelHeading, QueryPanel } from './QueryPanel'
import { type LngLatBounds, type PopupTarget, ResultsMap } from './ResultsMap'
import { type AreaChoice, bboxArea, toSavedArea, toSearchArea } from './searchArea'
import { useElapsedSeconds, useOverpassRun } from './useOverpassRun'

export const EXAMPLE_QUERY = `[timeout:60];
// Cafes without opening hours
nwr[amenity=cafe][!opening_hours]({{area}});
out center;
`

// Searching a box of more than this many square degrees is asking for a timeout.
const LARGE_AREA_SQ_DEGREES = 4

const viewBbox = (map: Pick<MapRef, 'getBounds'>): Bbox => {
  const b = map.getBounds()
  const clamp = (n: number, max: number) => Math.max(-max, Math.min(max, n))
  return [
    clamp(b.getSouth(), 90),
    clamp(b.getWest(), 180),
    clamp(b.getNorth(), 90),
    clamp(b.getEast(), 180),
  ]
}

interface OverpassWorkbenchProps {
  header: ReactNode
  initialQuery: string
  initialArea?: AreaChoice
  initialBounds?: LngLatBounds
  submitLabel: string
  isSubmitting: boolean
  onSubmit: (query: string, area: SavedArea | null, tasks: TaskFeature[]) => void
  cancelLabel: string
  onCancel: () => void
  /** Shown above the query and map, e.g. why the last upload failed. */
  notice?: ReactNode
}

export const OverpassWorkbench = ({
  header,
  initialQuery,
  initialArea,
  initialBounds,
  submitLabel,
  isSubmitting,
  onSubmit,
  cancelLabel,
  onCancel,
  notice,
}: OverpassWorkbenchProps) => {
  const { t } = useIntl()
  const isDesktop = useIsDesktopLayoutContext()
  const mapRef = useRef<MapRef | null>(null)
  const [query, setQuery] = useState(initialQuery)
  const [view, setView] = useState<Bbox | null>(null)
  const [area, setArea] = useState<AreaChoice>(initialArea ?? { kind: 'view' })
  const [ranArea, setRanArea] = useState<AreaChoice | null>(null)
  const [popup, setPopup] = useState<PopupTarget | null>(null)
  // Refetched on focus, in case the user just changed their Overpass server in another tab.
  const { data: user } = useQuery({ ...whoamiOptions(), refetchOnWindowFocus: 'always' })
  const url = overpassUrl(user?.properties)
  const { run, cancel, dismissError, result, error, isRunning, startedAt } = useOverpassRun()

  const needsOutline = area.kind === 'place' && area.geometry === undefined
  const outline = useQuery({
    ...placeOutlineOptions(area.kind === 'place' ? area.place : undefined),
    enabled: needsOutline,
  })
  useEffect(() => {
    if (outline.isError) {
      toast.error(
        t({
          id: 'overpassWorkbench.area.outlineError',
          defaultMessage: 'Failed to load the geometry for the search area',
        })
      )
    }
  }, [outline.isError])

  const shownArea: AreaChoice =
    needsOutline && area.kind === 'place'
      ? { ...area, geometry: outline.isError ? null : outline.data }
      : area

  const updateView = (map: Pick<MapRef, 'getBounds'>) => setView(viewBbox(map))

  const handleRun = () => {
    if (!mapRef.current) return
    setPopup(null)
    const runArea = area
    run(
      {
        url,
        query,
        area: toSearchArea(area, viewBbox(mapRef.current)),
        isView: area.kind === 'view',
      },
      {
        // A query that searched the view already has its results in sight.
        onSuccess: (r) => {
          setRanArea(runArea)
          if (!r.searchedView) fitTo(mapRef.current, r.build.tasks)
        },
      }
    )
  }

  const searchBox = area.kind === 'view' ? view : area.kind === 'box' ? area.bbox : null

  // The results are for the query and area as they were when it ran. Panning
  // the map doesn't count as changing the area, since the view is only
  // searched when the query runs.
  const stale = !!result && (result.query !== query || ranArea !== area)
  const blocked = !result || stale || result.build.issues.some(isBlocking)

  const queryPanel = (
    <QueryPanel
      query={query}
      setQuery={setQuery}
      onRun={handleRun}
      isRunning={isRunning}
      error={error && isQueryProblem(error) ? error : null}
      area={area}
    />
  )

  const issues = result?.build.issues ?? []
  const dataAgeHours = Math.floor((result?.dataAgeMs ?? 0) / 3_600_000)
  const resultsPanel = (
    <div className="flex h-full min-h-0 flex-col gap-1.5">
      <PanelHeading>
        <h3 className="font-medium text-sm leading-none">
          {t({
            id: 'overpassWorkbench.results.heading',
            defaultMessage: 'Results',
            description: 'Heading over the map of the tasks an Overpass query would make',
          })}
        </h3>
        <p className="truncate text-fg-muted text-xs" aria-live="polite">
          {result &&
            t(
              {
                id: 'overpassWorkbench.summary',
                defaultMessage:
                  '<b>{count, plural, one {# task} other {# tasks}}</b> from {elements, plural, one {# element} other {# elements}} in {seconds, number, ::.0}s',
              },
              {
                count: result.build.tasks.length,
                elements: result.response.elements.length,
                seconds: result.durationMs / 1000,
                b: (chunks) => <span className="font-medium text-fg">{chunks}</span>,
              }
            )}
        </p>
      </PanelHeading>
      <div className="relative min-h-64 flex-1">
        {isRunning && (
          <MapOverlay>
            <RunningCard startedAt={startedAt} onCancel={cancel} />
          </MapOverlay>
        )}
        {error && !isQueryProblem(error) && (
          <MapOverlay>
            <RunErrorCard error={error} url={url} onDismiss={dismissError} />
          </MapOverlay>
        )}
        <ResultsMap
          mapRef={mapRef}
          initialBounds={initialBounds}
          tasks={result?.build.tasks ?? []}
          area={shownArea}
          setArea={setArea}
          searchedView={area.kind === 'view' ? (result?.searchedView ?? null) : null}
          areaTooLarge={
            placeholders(query).size > 0 &&
            !!searchBox &&
            bboxArea(searchBox) > LARGE_AREA_SQ_DEGREES
          }
          popup={popup}
          setPopup={setPopup}
          onLoad={updateView}
          onMoveEnd={updateView}
        />
      </div>
      {(issues.length > 0 || dataAgeHours > 0) && (
        <div className="max-h-[40%] min-h-0 overflow-y-auto pt-1.5">
          <IssueList issues={issues} dataAgeHours={dataAgeHours} />
        </div>
      )}
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {header}
      {notice}

      {isDesktop ? (
        <ResizablePanelGroup direction="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize={32} minSize={22} maxSize={50}>
            <div className="h-full overflow-y-auto pr-4">{queryPanel}</div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize={68} minSize={40}>
            <div className="h-full pl-2">{resultsPanel}</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          <div className="shrink-0">{queryPanel}</div>
          <div className="h-[70vh] shrink-0">{resultsPanel}</div>
        </div>
      )}

      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-line border-t pt-3">
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {cancelLabel}
        </Button>
        <Button
          disabled={blocked || isSubmitting}
          onClick={() =>
            result &&
            onSubmit(
              result.query,
              placeholders(result.query).size > 0 ? toSavedArea(area, result.area) : null,
              result.build.tasks
            )
          }
        >
          {submitLabel}
        </Button>
      </footer>
    </div>
  )
}

const MapOverlay = ({ children }: { children: ReactNode }) => (
  <div className="absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-panel/60 p-4">
    {children}
  </div>
)

const RunningCard = ({ startedAt, onCancel }: { startedAt: number; onCancel: () => void }) => {
  const { t } = useIntl()
  const elapsed = useElapsedSeconds(startedAt)

  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-popover px-4 py-3 shadow-md">
      <Spinner size="sm" />
      <span className="text-sm tabular-nums">
        {t(
          {
            id: 'overpassWorkbench.running',
            defaultMessage: 'Running query... {seconds, number}s',
          },
          { seconds: elapsed }
        )}
      </span>
      <Button variant="outline" size="sm" onClick={onCancel}>
        {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
      </Button>
    </div>
  )
}
