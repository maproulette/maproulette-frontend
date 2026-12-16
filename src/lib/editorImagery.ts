import type { StyleSpecification } from 'maplibre-gl'
import { type ImageryLayer, OSM_BRIGHT, styleImagery } from '@/components/Map/imagery'

/**
 * The imagery editors open on; either an ELI id or a tile URL template.
 * Null if the task map was showing a vector basemap that can't be shown
 * in most editors.
 */
export const editorImagery = (
  mapStyle: StyleSpecification,
  challenge: { imagery: string | null; drawable: boolean }
): string | null => {
  if (challenge.imagery && !challenge.drawable) return challenge.imagery
  const imagery = styleImagery(mapStyle)
  return imagery === OSM_BRIGHT ? null : imagery
}

const isUrl = (imagery: string) => imagery.startsWith('https://')

/** The value of iD's and Rapid's `background` hash parameter. */
export const editorBackground = (imagery: string): string =>
  isUrl(imagery) ? `custom:${imagery}` : imagery

export const josmNeedsCatalog = (imagery: string) => !isUrl(imagery)

/** JOSM's remote control command for adding the imagery as a layer */
export const josmImageryCommand = (
  josmHost: string,
  imagery: string,
  catalog: readonly ImageryLayer[]
): string | null => {
  const layer = isUrl(imagery) ? null : catalog.find((l) => l.id === imagery)
  if (!isUrl(imagery) && !layer) return null
  const params = layer
    ? { id: layer.id, title: layer.name, type: layer.type, url: layer.url }
    : { title: 'Custom', type: imagery.includes('{bbox}') ? 'wms' : 'tms', url: imagery }
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&')
  return `${josmHost}imagery?${query}`
}
