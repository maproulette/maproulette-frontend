import { z } from 'zod'
import { localStored } from '@/lib/storage'

const CustomBaseLayer = z.object({
  id: z.string(),
  name: z.string(),
  /** A tile template, drawn through `imageryStyle` like a challenge's custom URL. */
  url: z.string(),
})

export type CustomBaseLayer = z.infer<typeof CustomBaseLayer>

const stored = localStored('map.customBaseLayers', z.array(CustomBaseLayer), [])

export const getCustomBaseLayers = (): CustomBaseLayer[] => stored.get()

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `layer-${Date.now()}-${Math.floor(Math.random() * 1e6)}`

export const addCustomBaseLayer = (layer: Omit<CustomBaseLayer, 'id'>): CustomBaseLayer => {
  const created = { ...layer, id: newId() }
  stored.set([...stored.get(), created])
  return created
}

export const removeCustomBaseLayer = (id: string): void => {
  stored.set(stored.get().filter((layer) => layer.id !== id))
}

/**
 * Replace the mirror wholesale, used when syncing with the account's copy.
 */
export const replaceCustomBaseLayers = (layers: CustomBaseLayer[]): void => stored.set(layers)

export const toUserBasemap = (layer: CustomBaseLayer) => ({
  // The backend assigns real ids; a client-side layer has a string id, so send
  // 0 and let it allocate one.
  id: Number.isFinite(Number(layer.id)) ? Number(layer.id) : 0,
  name: layer.name,
  url: layer.url,
  overlay: false,
})

export const toStoredLayer = (basemap: {
  id: number
  name: string
  url: string
}): CustomBaseLayer => ({
  id: String(basemap.id),
  name: basemap.name,
  url: basemap.url,
})
