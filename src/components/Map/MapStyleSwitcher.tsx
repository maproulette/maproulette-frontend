import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import type { Map as MaplibreMap, StyleSpecification } from 'maplibre-gl'
import { useId, useMemo, useState } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { Button } from '@/components/ui/Button'
import {
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPanel,
} from '@/components/ui/Combobox'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Spinner } from '@/components/ui/Spinner'
import { useCustomBaseLayers } from '@/contexts/CustomBaseLayersContext'
import { useIntl } from '@/i18n'
import type { Bbox2D } from '@/types/Map'
import {
  type ImageryLayer,
  imageryCatalogOptions,
  imageryStyle,
  OSM_BRIGHT,
  osmBrightStyle,
  pickableLayers,
  searchLayers,
  styleImagery,
  templateProblem,
} from './imagery'
import { saveMapImagery } from './mapStyles'

interface MapStyleSwitcherProps {
  map: React.RefObject<MapRef | null>
  mapLoaded: boolean
  recommended?: StyleSpecification | null
}

interface PinnedOption {
  id: string
  name: string
  imagery: string | null
  style: StyleSpecification | null
  save: boolean
  note?: string
  onRemove?: () => void
}

const viewArea = (map: MaplibreMap | undefined): Bbox2D | null => {
  if (!map) return null
  const bounds = map.getBounds()
  return [
    Math.max(-180, bounds.getWest()),
    Math.max(-90, bounds.getSouth()),
    Math.min(180, bounds.getEast()),
    Math.min(90, bounds.getNorth()),
  ]
}

export const MapStyleSwitcher = ({ map, mapLoaded, recommended }: MapStyleSwitcherProps) => {
  const { t } = useIntl()
  const [current, setCurrent] = useState(() => styleImagery(map.current?.getMap().getStyle()))
  const [query, setQuery] = useState('')
  const [area] = useState(() => viewArea(map.current?.getMap()))
  const { data: catalog, isPending, isError } = useQuery(imageryCatalogOptions())
  const { layers: customLayers, addLayer, removeLayer } = useCustomBaseLayers()

  const pick = (
    imagery: string | null,
    style: StyleSpecification | null,
    save: boolean,
    layer?: ImageryLayer
  ) => {
    if (!map.current || !mapLoaded || !style || !imagery) return
    map.current.getMap().setStyle(style)
    setCurrent(imagery)
    if (save) saveMapImagery(imagery, layer)
  }

  const recommendedImagery = styleImagery(recommended)
  const pinned: PinnedOption[] = [
    ...(recommended
      ? [
          {
            id: 'recommended',
            name: recommendedImagery?.startsWith('https://')
              ? t({ id: 'map.styleSwitcher.customImagery', defaultMessage: 'Custom imagery' })
              : (recommended.name ?? ''),
            imagery: recommendedImagery,
            style: recommended,
            save: false,
            note: t({
              id: 'map.styleSwitcher.recommended',
              defaultMessage: 'recommended',
              description: "After the name of the imagery the challenge's author picked",
            }),
          },
        ]
      : []),
    {
      id: OSM_BRIGHT,
      name: osmBrightStyle().name ?? '',
      imagery: OSM_BRIGHT,
      style: osmBrightStyle(),
      save: true,
    },
    ...customLayers.map((layer) => {
      const style = templateProblem(layer.url) ? null : imageryStyle(layer.url, [])
      return {
        id: layer.id,
        name: layer.name,
        imagery: layer.url,
        style,
        save: true,
        note: style
          ? undefined
          : t({
              id: 'map.styleSwitcher.unusable',
              defaultMessage: "can't be shown",
              description: "After the name of a mapper's own layer whose URL MapRoulette can't use",
            }),
        onRemove: () => removeLayer(layer.id),
      }
    }),
  ]

  const ranked = useMemo(() => (catalog ? pickableLayers(catalog, area) : []), [catalog, area])
  const shownPinned = searchLayers(pinned, query)
  const shownLayers = useMemo(() => searchLayers(ranked, query), [ranked, query])
  const searching = query.trim() !== ''

  return (
    <div className="flex max-h-[70vh] flex-col">
      <ComboboxPanel className="min-h-0 flex-1">
        <ComboboxInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t({
            id: 'map.styleSwitcher.searchLabel',
            defaultMessage: 'Search map styles',
          })}
          placeholder={t(
            {
              id: 'map.styleSwitcher.searchPlaceholder',
              defaultMessage: 'Search {count, plural, one {# layer} other {# layers}}',
            },
            { count: pinned.length + ranked.length }
          )}
        />
        <ComboboxList
          aria-label={t({ id: 'map.styleSwitcher.listLabel', defaultMessage: 'Map styles' })}
        >
          {shownPinned.map((option) => (
            <ComboboxItem
              key={option.id}
              selected={option.imagery === current}
              aria-disabled={!option.style || undefined}
              onSelect={() => pick(option.imagery, option.style, option.save)}
              className="aria-disabled:text-fg-muted"
            >
              <span className="flex items-center gap-1">
                <span className="min-w-0 flex-1 truncate">
                  {option.name}
                  {option.note && <span className="text-fg-muted"> · {option.note}</span>}
                </span>
                {option.onRemove && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      option.onRemove?.()
                    }}
                    className="rounded p-0.5 text-fg-subtle hover:text-danger"
                    aria-label={t(
                      { id: 'common.removeWithName', defaultMessage: 'Remove {name}' },
                      { name: option.name }
                    )}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </span>
            </ComboboxItem>
          ))}
          {shownLayers.map((layer) => (
            <ComboboxItem
              key={layer.id}
              selected={layer.id === current}
              onSelect={() =>
                catalog && pick(layer.id, imageryStyle(layer.id, catalog), true, layer)
              }
            >
              {layer.name}
            </ComboboxItem>
          ))}
        </ComboboxList>
        {isPending && (
          <div className="flex justify-center py-3">
            <Spinner className="text-fg-subtle" />
          </div>
        )}
        {isError && (
          <p className="px-3 py-2 text-danger text-sm">
            {t({
              id: 'map.styleSwitcher.catalogFailed',
              defaultMessage: "Couldn't load the imagery index.",
            })}
          </p>
        )}
        {searching && !isPending && shownPinned.length + shownLayers.length === 0 && (
          <ComboboxEmpty>
            {t({ id: 'map.styleSwitcher.noMatches', defaultMessage: 'No layers match.' })}
          </ComboboxEmpty>
        )}
      </ComboboxPanel>
      <div className="shrink-0 border-line border-t p-2">
        <AddLayerForm onAdd={addLayer} />
      </div>
    </div>
  )
}

const AddLayerForm = ({ onAdd }: { onAdd: (layer: { name: string; url: string }) => void }) => {
  const { t } = useIntl()
  const fieldId = useId()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const problem = url.trim() ? templateProblem(url.trim()) : null

  if (!adding) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="w-full gap-1.5"
        onClick={() => setAdding(true)}
      >
        <Plus className="size-4" />
        {t({ id: 'map.styleSwitcher.addCustom', defaultMessage: 'Add your own layer' })}
      </Button>
    )
  }

  const add = () => {
    onAdd({ name: name.trim(), url: url.trim() })
    setName('')
    setUrl('')
    setAdding(false)
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-name`}>
          {t({ id: 'common.name', defaultMessage: 'Name' })}
        </Label>
        <Input
          id={`${fieldId}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t({ id: 'map.styleSwitcher.namePlaceholder', defaultMessage: 'My imagery' })}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-url`}>
          {t({ id: 'map.styleSwitcher.xyzUrlLabel', defaultMessage: 'Tile URL' })}
        </Label>
        <Input
          id={`${fieldId}-url`}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.org/tile/{z}/{x}/{y}.png"
          aria-invalid={!!problem || undefined}
          aria-describedby={`${fieldId}-url-help`}
        />
        <p
          id={`${fieldId}-url-help`}
          className={problem ? 'text-danger text-xs' : 'text-fg-muted text-xs'}
        >
          {problem === 'notHttps'
            ? t({
                id: 'map.styleSwitcher.urlNotHttps',
                defaultMessage: 'Enter a URL starting with https://, with no spaces',
              })
            : problem === 'noPlaceholders'
              ? t({
                  id: 'map.styleSwitcher.urlNoPlaceholders',
                  defaultMessage: 'The URL has no tile or WMS placeholders',
                })
              : t({
                  id: 'map.styleSwitcher.urlDescription',
                  defaultMessage: "Use '{z}', '{x}' and '{y}' for tiles, or '{bbox}' for WMS.",
                })}
        </p>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={() => setAdding(false)}>
          {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
        </Button>
        <Button size="sm" disabled={!name.trim() || !url.trim() || !!problem} onClick={add}>
          {t({ id: 'map.styleSwitcher.addLayer', defaultMessage: 'Add layer' })}
        </Button>
      </div>
    </div>
  )
}
