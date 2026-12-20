import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { runQuery } from '@/api/overpass'
import { placeholders, prepareQuery, type SearchArea } from '@/lib/overpassQuery'
import { buildTasks, type OverpassResponse, type TaskBuild } from '@/lib/overpassTasks'
import type { Bbox2D } from '@/types/Map'

export interface OverpassRun {
  /** The query as the user wrote it, before placeholders were filled in. */
  query: string
  /** The area the query searched. */
  area: SearchArea
  response: OverpassResponse
  build: TaskBuild
  /** The map view that was searched, if the query searched the view. */
  searchedView: Bbox2D | null
  durationMs: number
  /** How far the server's data was behind OpenStreetMap, or null if it didn't say. */
  dataAgeMs: number | null
}

interface RunInput {
  url: string
  query: string
  area: SearchArea
  /** Whether `area` is just the map view. */
  isView: boolean
}

export const useOverpassRun = () => {
  const abort = useRef<AbortController | null>(null)

  const mutation = useMutation({
    mutationFn: async ({ url, query, area, isView }: RunInput): Promise<OverpassRun> => {
      abort.current = new AbortController()
      const started = performance.now()
      const response = await runQuery(url, prepareQuery(query, area), abort.current.signal)
      return {
        query,
        area,
        response,
        build: buildTasks(response),
        searchedView: isView && placeholders(query).size > 0 ? area.bbox : null,
        durationMs: performance.now() - started,
        dataAgeMs: response.osm3s?.timestamp_osm_base
          ? Date.now() - Date.parse(response.osm3s.timestamp_osm_base)
          : null,
      }
    },
  })

  useEffect(() => () => abort.current?.abort(), [])

  return {
    run: mutation.mutate,
    cancel: () => {
      abort.current?.abort()
      mutation.reset()
    },
    dismissError: mutation.reset,
    result: mutation.data,
    error: mutation.error,
    isRunning: mutation.isPending,
    startedAt: mutation.submittedAt,
  }
}

export const useElapsedSeconds = (startedAt: number) => {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, Math.floor((now - startedAt) / 1000))
}
