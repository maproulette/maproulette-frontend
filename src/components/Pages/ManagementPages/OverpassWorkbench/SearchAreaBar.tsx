import { useQueryClient } from '@tanstack/react-query'
import turfBbox from '@turf/bbox'
import { MapPin, VectorSquare, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { type HexColor, TerraDraw, TerraDrawRectangleMode } from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'
import { type PlaceSuggestion, placeOutlineOptions, searchAreas } from '@/api/nominatim'
import { Button } from '@/components/ui/Button'
import { ButtonGroup } from '@/components/ui/ButtonGroup'
import { Input } from '@/components/ui/Input'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/Popover'
import { Spinner } from '@/components/ui/Spinner'
import { useIntl } from '@/i18n'
import type { Bbox } from '@/lib/overpassQuery'
import { cn } from '@/lib/utils'
import type { AreaChoice } from './searchArea'

// The same green the Explore page uses to highlight a searched-for place.
export const AREA_COLOR = '#00c94f'

interface SearchAreaBarProps {
  map: React.RefObject<MapRef | null>
  mapLoaded: boolean
  area: AreaChoice
  setArea: (area: AreaChoice) => void
  drawing: boolean
  setDrawing: (drawing: boolean) => void
}

export const SearchAreaBar = ({
  map,
  mapLoaded,
  area,
  setArea,
  drawing,
  setDrawing,
}: SearchAreaBarProps) => {
  const { t } = useIntl()

  const clear = () => setArea({ kind: 'view' })

  return (
    <div className="absolute top-2 left-2 z-10 flex w-96 max-w-[calc(100%-4rem)] gap-1.5 rounded-xl border border-line bg-popover p-1.5 shadow-md">
      {/* Keyed so the text resets when the area stops being a place. */}
      <PlaceSearch
        key={area.kind === 'place' ? area.name : area.kind}
        initialText={area.kind === 'place' ? area.name : ''}
        selected={area.kind === 'place'}
        onClear={clear}
        onSelect={(choice) => {
          setArea(choice)
          const [s, w, n, e] = choice.bbox
          map.current?.fitBounds(
            [
              [w, s],
              [e, n],
            ],
            { padding: 40, duration: 500 }
          )
        }}
      />
      <ButtonGroup>
        <Button
          size="sm"
          variant={drawing || area.kind === 'box' ? 'success' : 'outline'}
          onClick={() => setDrawing(!drawing)}
          disabled={!mapLoaded}
          aria-pressed={drawing}
        >
          <VectorSquare />
          {drawing
            ? t({ id: 'overpassWorkbench.area.drawing', defaultMessage: 'Drag on the map' })
            : area.kind === 'box'
              ? t({ id: 'overpassWorkbench.area.redraw', defaultMessage: 'Redraw box' })
              : t({ id: 'overpassWorkbench.area.draw', defaultMessage: 'Draw box' })}
        </Button>
        {area.kind === 'box' && !drawing && (
          <Button
            size="sm"
            variant="success"
            className="px-2"
            onClick={clear}
            aria-label={t({ id: 'overpassWorkbench.area.removeBox', defaultMessage: 'Remove box' })}
          >
            <X />
          </Button>
        )}
      </ButtonGroup>
      {mapLoaded && (
        <BoxDrawer
          map={map}
          drawing={drawing}
          onDraw={(bbox) => {
            setArea({ kind: 'box', bbox })
            setDrawing(false)
          }}
        />
      )}
    </div>
  )
}

/** Runs terra-draw's rectangle tool while `drawing` is set. */
const BoxDrawer = ({
  map,
  drawing,
  onDraw,
}: {
  map: React.RefObject<MapRef | null>
  drawing: boolean
  onDraw: (bbox: Bbox) => void
}) => {
  const drawRef = useRef<TerraDraw | null>(null)
  const onDrawRef = useRef(onDraw)
  onDrawRef.current = onDraw

  useEffect(() => {
    const instance = map.current?.getMap()
    if (!instance) return
    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map: instance, prefixId: 'td-overpass-box' }),
      modes: [
        new TerraDrawRectangleMode({
          styles: {
            fillColor: AREA_COLOR as HexColor,
            outlineColor: AREA_COLOR as HexColor,
            fillOpacity: 0.1,
            outlineWidth: 2,
          },
        }),
      ],
    })
    draw.start()
    draw.setMode('static')
    draw.on('finish', (id) => {
      const feature = draw.getSnapshotFeature(id)
      // The box is drawn by the results map from here on, so terra-draw's copy goes.
      draw.clear()
      if (!feature) return
      const [w, s, e, n] = turfBbox(feature)
      onDrawRef.current([s, w, n, e])
    })
    drawRef.current = draw
    return () => {
      draw.stop()
      drawRef.current = null
    }
  }, [map])

  useEffect(() => {
    drawRef.current?.setMode(drawing ? 'rectangle' : 'static')
  }, [drawing])

  return null
}

const PlaceSearch = ({
  initialText,
  selected,
  onClear,
  onSelect,
}: {
  initialText: string
  selected: boolean
  onClear: () => void
  onSelect: (choice: AreaChoice & { kind: 'place' }) => void
}) => {
  const { t } = useIntl()
  const queryClient = useQueryClient()
  const [text, setText] = useState(initialText)
  const [results, setResults] = useState<PlaceSuggestion[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = async () => {
    if (!text.trim()) return
    setBusy(true)
    setError(null)
    try {
      setResults(await searchAreas(text.trim()))
    } catch (e) {
      setError(String(e))
    } finally {
      setBusy(false)
    }
  }

  const pick = async (place: PlaceSuggestion) => {
    setResults(null)
    setText(place.display_name)
    if (!place.osm_type || place.osm_id === undefined || !place.boundingbox) return
    const type: 'way' | 'relation' = place.osm_type === 'way' ? 'way' : 'relation'
    const [minLat, maxLat, minLon, maxLon] = place.boundingbox.map(Number)
    setBusy(true)
    try {
      const area = { type, id: place.osm_id }
      onSelect({
        kind: 'place',
        name: place.display_name,
        bbox: [minLat, minLon, maxLat, maxLon],
        place: area,
        geometry: await queryClient.fetchQuery(placeOutlineOptions(area)),
      })
    } catch (e) {
      setError(String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Popover
      open={results !== null || error !== null}
      onOpenChange={(open) => {
        if (open) return
        setResults(null)
        setError(null)
      }}
    >
      <PopoverAnchor asChild>
        <div className="relative min-w-0 flex-1">
          <MapPin className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-fg-subtle" />
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                search()
              }
            }}
            placeholder={t({
              id: 'overpassWorkbench.area.searchPlaceholder',
              defaultMessage: 'Find a place',
            })}
            aria-label={t({
              id: 'overpassWorkbench.area.searchAriaLabel',
              defaultMessage: 'Find a place to look in',
            })}
            className={cn('h-8 pr-7 pl-8 text-sm', selected && 'border-[#00c94f] font-medium')}
          />
          <div className="-translate-y-1/2 absolute top-1/2 right-1.5 flex">
            {busy ? (
              <Spinner size="sm" />
            ) : (
              (selected || text) && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-5 text-fg-subtle"
                  onClick={() => {
                    setText('')
                    onClear()
                  }}
                  aria-label={t({
                    id: 'overpassWorkbench.area.clearPlace',
                    defaultMessage: 'Clear place',
                  })}
                >
                  <X className="size-3.5" />
                </Button>
              )
            )}
          </div>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-80 p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {error ? (
          <p className="px-2 py-1.5 text-danger text-xs">
            {t(
              {
                id: 'overpassWorkbench.area.searchFailed',
                defaultMessage: "Couldn't search for places ({error})",
              },
              { error }
            )}
          </p>
        ) : results?.length === 0 ? (
          <p className="px-2 py-1.5 text-fg-muted text-xs">
            {t({
              id: 'overpassWorkbench.area.noPlaces',
              defaultMessage: 'No places with a boundary match that search.',
            })}
          </p>
        ) : (
          <ul className="max-h-64 overflow-y-auto">
            {results?.map((place) => {
              const [primary, ...rest] = place.display_name.split(',')
              return (
                <li key={place.place_id}>
                  <button
                    type="button"
                    onClick={() => pick(place)}
                    className={cn('w-full rounded-md px-2 py-1.5 text-left hover:bg-muted')}
                  >
                    <div className="font-medium text-sm">{primary}</div>
                    {rest.length > 0 && (
                      <div className="truncate text-fg-muted text-xs">{rest.join(',').trim()}</div>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
