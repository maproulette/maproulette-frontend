import type { Feature, Geometry } from 'geojson'
import osmtogeojson from 'osmtogeojson'

export interface OverpassElement {
  type: string
  id: number
  tags?: Record<string, string>
  nodes?: number[]
  members?: { type: string; ref: number; role: string }[]
  [key: string]: unknown
}

export interface OverpassResponse {
  osm3s?: { timestamp_osm_base?: string }
  elements: OverpassElement[]
  remark?: string
}

/** A task as the v3 tasks endpoint takes it: keyed by its OSM element, with its tags. */
export type TaskFeature = Feature<Geometry, Record<string, string>> & { id: string }

/**
 * Problems that apply to particular elements:
 * - noGeometry: tagged elements that came back without enough geometry to draw
 * - wayVertices: tagged nodes that are also vertices of ways in the result,
 *   usually pulled in by `>;` rather than wanted as tasks
 * - incomplete: features missing parts, because some members weren't in the result
 */
type ElementIssueKind =
  | 'noGeometry'
  | 'wayVertices'
  | 'untagged'
  | 'incomplete'
  | 'propertiesTooLarge'

export type TaskIssue =
  | { kind: ElementIssueKind; ids: string[] }
  | { kind: 'tooManyTasks'; count: number; max: number }
  | { kind: 'empty' }

// Limits enforced by the v3 tasks endpoint.
const MAX_TASKS = 100_000
const MAX_PROPERTIES_BYTES = 64 * 1024

export const isBlocking = (issue: TaskIssue): boolean =>
  issue.kind === 'propertiesTooLarge' || issue.kind === 'tooManyTasks' || issue.kind === 'empty'

export interface TaskBuild {
  tasks: TaskFeature[]
  issues: TaskIssue[]
  /** Count of elements by OSM type in the raw response. */
  elementCounts: Record<string, number>
}

const elementKey = (e: { type: string; id: number }) => `${e.type}/${e.id}`

export const buildTasks = (response: OverpassResponse): TaskBuild => {
  const { elements } = response
  const features = osmtogeojson(response, { flatProperties: false }).features as Feature<
    Geometry,
    { tags?: Record<string, string>; tainted?: boolean }
  >[]

  const tasks: TaskFeature[] = features.map((f) => ({
    type: 'Feature',
    id: String(f.id),
    geometry: f.geometry,
    properties: f.properties.tags ?? {},
  }))
  const taskKeys = new Set(tasks.map((t) => t.id))

  const wayNodes = new Set(elements.filter((e) => e.type === 'way').flatMap((w) => w.nodes ?? []))

  const issues: TaskIssue[] = []
  const add = (kind: ElementIssueKind, ids: string[]) => {
    if (ids.length > 0) issues.push({ kind, ids })
  }
  if (tasks.length === 0) issues.push({ kind: 'empty' })
  if (tasks.length > MAX_TASKS)
    issues.push({ kind: 'tooManyTasks', count: tasks.length, max: MAX_TASKS })
  add(
    'propertiesTooLarge',
    tasks
      .filter(
        (t) => new TextEncoder().encode(JSON.stringify(t.properties)).length > MAX_PROPERTIES_BYTES
      )
      .map((t) => t.id)
  )
  add('noGeometry', elements.filter((e) => e.tags && !taskKeys.has(elementKey(e))).map(elementKey))
  add(
    'wayVertices',
    tasks
      .filter((t) => t.id.startsWith('node/') && wayNodes.has(Number(t.id.slice(5))))
      .map((t) => t.id)
  )
  add(
    'untagged',
    tasks.filter((t) => Object.keys(t.properties).length === 0).map((t) => t.id)
  )
  add(
    'incomplete',
    features.filter((f) => f.properties.tainted).map((f) => String(f.id))
  )

  const elementCounts: Record<string, number> = {}
  for (const e of elements) elementCounts[e.type] = (elementCounts[e.type] ?? 0) + 1

  return { tasks, issues, elementCounts }
}

export const toNdjson = (tasks: TaskFeature[]): string =>
  tasks.map((t) => `${JSON.stringify(t)}\n`).join('')
