import { useLocation } from '@tanstack/react-router'
import { z } from 'zod'
import { parseMapHash } from '@/components/Map/mapUrlHash'
import { localStored } from '@/lib/storage'

export const EXPLORE_INITIAL_VIEW = { longitude: 0, latitude: 0, zoom: 2 }

export const chosenExploreView = (hash: string): string | undefined => {
  const view = parseMapHash(hash)
  if (!view) return undefined
  const [longitude, latitude] = view.center
  const isInitialView =
    longitude === EXPLORE_INITIAL_VIEW.longitude &&
    latitude === EXPLORE_INITIAL_VIEW.latitude &&
    view.zoom === EXPLORE_INITIAL_VIEW.zoom
  return isInitialView ? undefined : hash.replace(/^#/, '')
}

export const useExploreViewHash = (): string | undefined =>
  useLocation({ select: (location) => chosenExploreView(location.hash) })

const savedExploreView = localStored('explore.view', z.string(), '')

export const saveExploreView = (hash: string) => savedExploreView.set(hash.replace(/^#/, ''))

export const restoredExploreView = (): string | undefined =>
  chosenExploreView(savedExploreView.get())
