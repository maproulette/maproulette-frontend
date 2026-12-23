import type { Feature, FeatureCollection } from 'geojson'
import { FileText, FileUp } from 'lucide-react'
import type { MapLayerMouseEvent } from 'maplibre-gl'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { FeatureLayers, FitToFeatures, featureLayerIds } from '@/components/Map/FeatureLayers'
import { FeaturePopup } from '@/components/Map/FeaturePopup'
import { MapGL } from '@/components/Map/MapGL'
import { getCurrentMapStyle } from '@/components/Map/mapStyles'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useIntl } from '@/i18n'
import { previewFeatures } from '@/lib/taskFile'
import { cn } from '@/lib/utils'
import 'maplibre-gl/dist/maplibre-gl.css'

/**
 * A hidden file input and a function that opens it. The input lives with the
 * caller rather than the picker, so a click elsewhere (like a wizard's Next
 * button) can open the browser's file dialog before the picker is shown.
 */
export const useFilePicker = (onPick: (file: File) => void) => {
  const ref = useRef<HTMLInputElement>(null)
  const input = (
    <input
      ref={ref}
      type="file"
      accept=".geojson,.json,.ndjson,.geojsonl,.jsonl"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) onPick(file)
        // So picking the same file again still fires a change
        e.target.value = ''
      }}
    />
  )
  return { input, open: () => ref.current?.click() }
}

/** The features in `file`, or null while they're being read. */
export const useFilePreview = (file: File | null) => {
  const [features, setFeatures] = useState<Feature[] | null>(null)
  useEffect(() => {
    setFeatures(null)
    if (!file) return
    let current = true
    previewFeatures(file).then((f) => current && setFeatures(f))
    return () => {
      current = false
    }
  }, [file])
  return features
}

interface TaskFilePickerProps {
  file: File | null
  features: Feature[] | null
  onChoose: () => void
  onDrop: (file: File) => void
  disabled?: boolean
}

/** A drop zone for a GeoJSON file of tasks, and a map of what's in it once it's picked. */
export const TaskFilePicker = ({
  file,
  features,
  onChoose,
  onDrop,
  disabled,
}: TaskFilePickerProps) => {
  const { t, formatNumber } = useIntl()
  const [dragging, setDragging] = useState(false)

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(true)
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const dropped = e.dataTransfer.files[0]
      if (dropped && !disabled) onDrop(dropped)
    },
  }

  if (!file) {
    return (
      <div
        {...dropHandlers}
        className={cn(
          'flex min-h-48 flex-1 flex-col items-center justify-center gap-3 rounded-lg border-2 border-line-strong border-dashed px-6 py-8 text-center transition-colors',
          dragging && 'border-accent bg-accent/10'
        )}
      >
        <FileUp className="h-8 w-8 text-fg-muted" />
        <Button size="lg" onClick={onChoose} disabled={disabled}>
          {t({ id: 'challengeTasks.picker.choose', defaultMessage: 'Choose a GeoJSON file' })}
        </Button>
        <p className="text-fg-muted text-sm">
          {t({ id: 'challengeTasks.picker.drop', defaultMessage: 'or drop it here' })}
        </p>
      </div>
    )
  }

  const size = file.size < 1024 * 1024 ? file.size / 1024 : file.size / 1024 / 1024
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div
        {...dropHandlers}
        className={cn(
          'flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line px-3 py-2 transition-colors',
          dragging && 'border-accent border-dashed bg-accent/10'
        )}
      >
        <FileText className="size-4 shrink-0 text-fg-muted" />
        <span className="min-w-0 truncate font-medium text-sm">{file.name}</span>
        <span className="text-fg-muted text-sm">
          {features
            ? t(
                {
                  id: 'challengeTasks.picker.count',
                  defaultMessage:
                    '{count, plural, one {# feature, {size}} other {# features, {size}}}',
                },
                {
                  count: features.length,
                  size: formatNumber(size, {
                    style: 'unit',
                    unit: file.size < 1024 * 1024 ? 'kilobyte' : 'megabyte',
                    maximumFractionDigits: 1,
                  }),
                }
              )
            : t({ id: 'challengeTasks.picker.reading', defaultMessage: 'Reading the file...' })}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={onChoose}
          disabled={disabled}
        >
          {t({
            id: 'challengeTasks.picker.chooseAnother',
            defaultMessage: 'Choose a different file',
          })}
        </Button>
      </div>
      {features ? <PreviewMap features={features} /> : <Spinner size="sm" />}
    </div>
  )
}

const PreviewMap = ({ features }: { features: Feature[] }) => {
  const source = useId().replace(/:/g, '-')
  const [popup, setPopup] = useState<{ index: number; lngLat: [number, number] } | null>(null)
  const [hovering, setHovering] = useState(false)
  // Features are looked up by index, since ids may be missing or repeated
  // until the upload checks them.
  const data = useMemo<FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: features.map((f, i) => ({ ...f, properties: { key: String(i) } })),
    }),
    [features]
  )

  const handleClick = (e: MapLayerMouseEvent) => {
    const key = e.features?.[0]?.properties?.key as string | undefined
    setPopup(key ? { index: Number(key), lngLat: [e.lngLat.lng, e.lngLat.lat] } : null)
  }

  return (
    <div className="min-h-60 flex-1 overflow-hidden rounded-lg border border-line">
      <MapGL
        initialViewState={{ longitude: 0, latitude: 20, zoom: 1.5 }}
        mapStyle={getCurrentMapStyle()}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={featureLayerIds(source)}
        onClick={handleClick}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        cursor={hovering ? 'pointer' : 'grab'}
        dragRotate={false}
        touchPitch={false}
      >
        <FeatureLayers id={source} data={data} selected={popup ? String(popup.index) : undefined} />
        <FitToFeatures features={features} />
        {popup && (
          <FeaturePopup
            feature={features[popup.index]}
            lngLat={popup.lngLat}
            onClose={() => setPopup(null)}
          />
        )}
      </MapGL>
    </div>
  )
}
