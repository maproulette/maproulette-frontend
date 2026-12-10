import type { StyleSpecification } from 'maplibre-gl'
import { z } from 'zod'
import { localStored } from '@/lib/storage'
import { type ImageryLayer, imageryStyle, OSM_BRIGHT, osmBrightStyle } from './imagery'

// Raster basemap styles don't include a glyphs URL, but we need glyphs to
// render MapRoulette's overlay layer with task and cluster markers.
export const OVERLAY_GLYPHS_URL = 'https://tiles.openstreetmap.us/fonts/{fontstack}/{range}.pbf'

// We store the resolved imagery in localStorage (not just the id) so that
// the map can be displayed without fetching the entire ELI catalog first.
// (It still needs to be fetched if the user opens the layer menu though)
const savedImagery = localStored(
  'map.imagery',
  z.object({
    imagery: z.string(),
    layer: z
      .custom<ImageryLayer>(
        (v) => typeof v === 'object' && v !== null && 'id' in v && 'type' in v && 'url' in v
      )
      .optional(),
  }),
  { imagery: OSM_BRIGHT }
)

export const saveMapImagery = (imagery: string, layer?: ImageryLayer) =>
  savedImagery.set(layer ? { imagery, layer } : { imagery })

let current: { key: string; style: StyleSpecification } | null = null

/**
 * The style the mapper last picked with the Map style control, or the default
 * (OSM Bright) if they have not picked. This stashes styles and returns the
 * same value each time it's called (until the chosen style is changed by the
 * user) so that it can be passed into setStyle() without triggering a repaint.
 */
export const getCurrentMapStyle = (): StyleSpecification => {
  const saved = savedImagery.get()
  const key = JSON.stringify(saved)
  if (current?.key !== key) {
    const style = imageryStyle(saved.imagery, saved.layer ? [saved.layer] : [])
    current = { key, style: style ?? osmBrightStyle() }
  }
  return current.style
}
