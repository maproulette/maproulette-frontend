import { useNavigate, useSearch } from '@tanstack/react-router'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import type { AreaGeometry } from '@/api/nominatim'
import {
  clampBoundsString,
  DEFAULT_WORLD_BOUNDS,
  intersectBoundsStrings,
} from '@/components/Map/mapUtils'
import {
  SORT_BY_VALUES,
  type SortBy,
  VIEW_MODES,
  type ViewMode,
} from '@/components/Pages/ExploreChallengesPage/FilterBar/filterTypes'
import { localStored } from '@/lib/storage'
import type { ExploreChallengesRequest } from '@/types/Challenge'

export type LocationGeojson = AreaGeometry | null

export interface ExploreChallengesSearchContextType {
  extendedFindParams: ExploreChallengesRequest

  bounds: string
  setBounds: Dispatch<SetStateAction<string>>
  locationOsmType: string | undefined
  locationOsmId: number | undefined
  setLocationOsm: (osmType: string | undefined, osmId: number | undefined) => void
  locationBounds: string | undefined
  setLocationBounds: Dispatch<SetStateAction<string | undefined>>
  /** The viewport and the selected place don't overlap, so nothing can match */
  hasEmptyPlaceIntersection: boolean

  locationGeojson: LocationGeojson
  setLocationGeojson: Dispatch<SetStateAction<LocationGeojson>>
  /** Display name of the selected place, for labelling its outline on the map. */
  locationName: string | undefined
  setLocationName: Dispatch<SetStateAction<string | undefined>>
  pendingFitBounds: string | null
  clearPendingFitBounds: () => void
  requestFitBounds: (bounds: string) => void

  sortBy: SortBy
  setSortBy: Dispatch<SetStateAction<SortBy>>

  cluster: boolean
  setCluster: Dispatch<SetStateAction<boolean>>

  isLocationLoading: boolean
  setIsLocationLoading: Dispatch<SetStateAction<boolean>>

  viewMode: ViewMode
  setViewMode: Dispatch<SetStateAction<ViewMode>>
}

const ExploreChallengesSearchContext = createContext<
  ExploreChallengesSearchContextType | undefined
>(undefined)

interface ExploreChallengesSearchContextProviderProps {
  children: ReactNode
}

// Filters stored before difficulty and global were dropped still parse: zod
// strips the keys it doesn't know.
const PersistedFilters = z.object({
  sortBy: z.enum(SORT_BY_VALUES).optional(),
  locationOsmType: z.string().optional(),
  locationOsmId: z.number().optional(),
  locationBounds: z.string().optional(),
  locationName: z.string().optional(),
  viewMode: z.enum(VIEW_MODES).optional(),
  cluster: z.boolean().optional(),
})

const storedFilters = localStored('explore.filters', PersistedFilters, {})

const PAGE_SIZE = 48

/** Debounce before the filter state is written back to the URL. */
const URL_SYNC_DEBOUNCE_MS = 150

export const ExploreChallengesSearchContextProvider = ({
  children,
}: ExploreChallengesSearchContextProviderProps) => {
  const {
    sortBy: initialSortBy,
    osm_type: initialOsmType,
    osm_id: initialOsmId,
    viewMode: initialViewMode,
  } = useSearch({ from: '/_app/' })

  const [persistedFilters] = useState(storedFilters.get)

  const [sortBy, setSortBy] = useState<SortBy>(
    initialSortBy ?? persistedFilters.sortBy ?? 'default'
  )
  const [cluster, setCluster] = useState<boolean>(persistedFilters.cluster ?? true)
  const [viewMode, setViewMode] = useState<ViewMode>(
    (initialViewMode as ViewMode) ?? persistedFilters.viewMode ?? 'grid-map'
  )

  const [bounds, setBounds] = useState(DEFAULT_WORLD_BOUNDS)
  const [locationOsmType, setLocationOsmType] = useState<string | undefined>(
    initialOsmType ?? persistedFilters.locationOsmType
  )
  const [locationOsmId, setLocationOsmId] = useState<number | undefined>(
    initialOsmId ?? persistedFilters.locationOsmId
  )
  // Bounding box of the place picked in the location filter. Kept separate
  // from `bounds` (the map viewport) because the viewport is overwritten on
  // every map move, which would otherwise widen the results back out.
  const [locationBounds, setLocationBounds] = useState<string | undefined>(() => {
    // A place supplied in the URL wins over the stored one, and its bbox isn't
    // known until Nominatim resolves it, so don't seed a mismatched one.
    const urlPlaceDiffers =
      (initialOsmType !== undefined || initialOsmId !== undefined) &&
      (initialOsmType !== persistedFilters.locationOsmType ||
        initialOsmId !== persistedFilters.locationOsmId)
    return urlPlaceDiffers ? undefined : persistedFilters.locationBounds
  })
  const setLocationOsm = useCallback((osmType: string | undefined, osmId: number | undefined) => {
    setLocationOsmType(osmType)
    setLocationOsmId(osmId)
    if (osmType === undefined || osmId === undefined) setLocationBounds(undefined)
  }, [])

  const isInitialUrlSync = useRef(true)
  const isInitialPersist = useRef(true)

  useEffect(() => {
    if (initialSortBy === undefined && persistedFilters.sortBy) {
      setSortBy(persistedFilters.sortBy)
    }
    if (
      initialOsmType === undefined &&
      initialOsmId === undefined &&
      persistedFilters.locationOsmType !== undefined &&
      persistedFilters.locationOsmId !== undefined
    ) {
      setLocationOsmType(persistedFilters.locationOsmType)
      setLocationOsmId(persistedFilters.locationOsmId)
    }
    if (initialViewMode === undefined && persistedFilters.viewMode) {
      setViewMode(persistedFilters.viewMode)
    }
    if (persistedFilters.cluster !== undefined) {
      setCluster(persistedFilters.cluster)
    }
  }, [])

  useEffect(() => {
    if (isInitialUrlSync.current) {
      isInitialUrlSync.current = false
      return
    }

    if (initialSortBy !== undefined) {
      setSortBy(initialSortBy)
    }
    if (initialOsmType !== undefined || initialOsmId !== undefined) {
      setLocationOsmType(initialOsmType)
      setLocationOsmId(initialOsmId)
    }
    if (initialViewMode !== undefined) {
      setViewMode(initialViewMode as ViewMode)
    }
  }, [initialSortBy, initialOsmType, initialOsmId, initialViewMode])
  const [isLocationLoading, setIsLocationLoading] = useState(false)

  const [locationGeojson, setLocationGeojson] = useState<LocationGeojson>(null)
  // Persisted with the place itself so a reload can label the outline before
  // the Nominatim lookup that re-resolves it comes back.
  const [locationName, setLocationName] = useState<string | undefined>(
    persistedFilters.locationName
  )
  const [pendingFitBounds, setPendingFitBounds] = useState<string | null>(null)

  // All useCallback/useMemo hooks below are stored in the context value — stable references
  // prevent all context consumers from re-rendering on every provider render.
  const clearPendingFitBounds = useCallback(() => {
    setPendingFitBounds(null)
  }, [])

  const requestFitBounds = useCallback((boundsToFit: string) => {
    setPendingFitBounds(boundsToFit)
  }, [])

  // A challenge has to have a task in the viewport narrowed to the place's
  // bounding box. Only the map view narrows by viewport, since it puts the list
  // beside the markers, where the two have to agree.
  const isMapView = viewMode === 'grid-map'
  const viewportBounds = isMapView ? clampBoundsString(bounds) : DEFAULT_WORLD_BOUNDS
  const placeIntersection = locationBounds
    ? intersectBoundsStrings(viewportBounds, locationBounds)
    : viewportBounds
  // Nothing overlaps: no box expresses that, so the query is skipped instead.
  const hasEmptyPlaceIntersection = placeIntersection === null
  const effectiveBounds = placeIntersection ?? viewportBounds

  const searchParams = useMemo<ExploreChallengesRequest>(
    // v2 leaves out global challenges unless asked, but the map's tiles have them
    () => ({ bounds: effectiveBounds, global: true }),
    [effectiveBounds]
  )

  const navigate = useNavigate()
  const urlSyncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const extendedFindParams = useMemo<ExploreChallengesRequest>(
    () => ({
      ...searchParams,
      sortBy,
      limit: PAGE_SIZE,
    }),
    [searchParams, sortBy]
  )

  // Mirror the filter state into the URL. This lives with the state rather than
  // in FilterBar: the URL is a function of the filters, not of whether the
  // controls happen to be mounted, so moving or conditionally rendering the bar
  // cannot silently stop the sync.
  useEffect(() => {
    if (urlSyncTimeoutRef.current) {
      clearTimeout(urlSyncTimeoutRef.current)
    }

    urlSyncTimeoutRef.current = setTimeout(() => {
      navigate({
        to: '/',
        // not spread from the previous search, so retired params drop out of old URLs
        search: {
          sortBy: sortBy !== 'default' ? sortBy : undefined,
          osm_type: (locationOsmType as 'N' | 'W' | 'R' | undefined) ?? undefined,
          osm_id: locationOsmId ?? undefined,
          viewMode: viewMode !== 'grid-map' ? viewMode : undefined,
        },
        hash: true,
        replace: true,
      })
    }, URL_SYNC_DEBOUNCE_MS)

    return () => {
      clearTimeout(urlSyncTimeoutRef.current ?? undefined)
    }
  }, [sortBy, locationOsmType, locationOsmId, viewMode, navigate])

  useEffect(() => {
    if (isInitialPersist.current) {
      isInitialPersist.current = false
      return
    }

    storedFilters.set({
      sortBy: sortBy !== 'default' ? sortBy : undefined,
      locationOsmType: locationOsmType !== undefined ? locationOsmType : undefined,
      locationOsmId: locationOsmId !== undefined ? locationOsmId : undefined,
      locationBounds,
      locationName,
      viewMode: viewMode !== 'grid-map' ? viewMode : undefined,
      cluster: cluster !== true ? cluster : undefined,
    })
  }, [sortBy, locationOsmType, locationOsmId, locationBounds, locationName, viewMode, cluster])

  // Reason: context value must be stable to prevent all consumers from re-rendering
  const value = useMemo<ExploreChallengesSearchContextType>(
    () => ({
      extendedFindParams,
      bounds,
      setBounds,
      locationOsmType,
      locationOsmId,
      setLocationOsm,
      locationBounds,
      setLocationBounds,
      hasEmptyPlaceIntersection,
      locationGeojson,
      locationName,
      setLocationName,
      setLocationGeojson,
      pendingFitBounds,
      clearPendingFitBounds,
      requestFitBounds,
      sortBy,
      setSortBy,
      cluster,
      setCluster,
      isLocationLoading,
      setIsLocationLoading,
      viewMode,
      setViewMode,
    }),
    [
      extendedFindParams,
      bounds,
      locationOsmType,
      locationOsmId,
      setLocationOsm,
      locationBounds,
      hasEmptyPlaceIntersection,
      locationGeojson,
      locationName,
      setLocationName,
      pendingFitBounds,
      clearPendingFitBounds,
      requestFitBounds,
      sortBy,
      cluster,
      isLocationLoading,
      viewMode,
    ]
  )

  return (
    <ExploreChallengesSearchContext.Provider value={value}>
      {children}
    </ExploreChallengesSearchContext.Provider>
  )
}

export const useExploreChallengesSearchContext = () => {
  const context = useContext(ExploreChallengesSearchContext)
  if (context === undefined) {
    throw new Error(
      'useExploreChallengesSearchContext must be used within an ExploreChallengesSearchContextProvider'
    )
  }
  return context
}
