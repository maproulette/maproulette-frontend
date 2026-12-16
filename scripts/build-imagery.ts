// Builds src/data/imagery.json from the editor layer index (ELI). Runs on
// postinstall. The output isn't committed because GitHub push protection flags
// the Mapbox tokens in some ELI URLs. Output is CC BY-SA 3.0.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { ImageryLayer } from '../src/components/Map/imagery.ts'

interface EliProperties {
  id: string
  name: string
  type: string
  url: string
  category?: string
  overlay?: boolean
  best?: boolean
  min_zoom?: number
  max_zoom?: number
  available_projections?: string[]
  attribution?: { text?: string; url?: string }
  start_date?: string
  end_date?: string
}

interface EliFeature {
  properties: EliProperties
  geometry: { type: string; coordinates: unknown } | null
}

// EPSG codes for Web Mercator (sidenote: why tf does it have so many equivalent codes?!)
const MERCATOR = [
  'EPSG:3857',
  'EPSG:900913',
  'EPSG:3587',
  'EPSG:54004',
  'EPSG:41001',
  'EPSG:102113',
  'EPSG:102100',
  'EPSG:3785',
]

const round = (n: number) => Math.round(n * 1000) / 1000

type Box = [number, number, number, number]

const bbox = (coordinates: unknown): Box => {
  let [west, south, east, north] = [180, 90, -180, -90]
  const visit = (c: unknown) => {
    if (!Array.isArray(c)) return
    if (typeof c[0] === 'number') {
      west = Math.min(west, c[0])
      east = Math.max(east, c[0])
      south = Math.min(south, c[1])
      north = Math.max(north, c[1])
    } else {
      c.forEach(visit)
    }
  }
  visit(coordinates)
  return [round(west), round(south), round(east), round(north)]
}

const overlap = (a: Box, b: Box) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]

// One box per polygon, merged where they overlap. A single box for France,
// with its overseas regions, would claim most of the world.
const bboxes = (geometry: { type: string; coordinates: unknown }): Box[] => {
  const parts =
    geometry.type === 'MultiPolygon' ? (geometry.coordinates as unknown[]) : [geometry.coordinates]
  const boxes = parts.map(bbox)
  for (let merged = true; merged; ) {
    merged = false
    for (let i = 0; i < boxes.length && !merged; i++) {
      for (let j = i + 1; j < boxes.length && !merged; j++) {
        if (!overlap(boxes[i], boxes[j])) continue
        const [a, b] = [boxes[i], boxes[j]]
        boxes[i] = [
          Math.min(a[0], b[0]),
          Math.min(a[1], b[1]),
          Math.max(a[2], b[2]),
          Math.max(a[3], b[3]),
        ]
        boxes.splice(j, 1)
        merged = true
      }
    }
  }
  return boxes
}

const toLayer = ({ properties: p, geometry }: EliFeature): ImageryLayer | null => {
  if (p.type !== 'tms' && p.type !== 'wms' && p.type !== 'bing') return null
  // browsers block http tiles on an https page
  if (p.url.startsWith('http://')) return null
  const projection =
    p.type === 'wms' ? MERCATOR.find((code) => p.available_projections?.includes(code)) : undefined
  if (p.type === 'wms' && !projection) return null

  const layer: ImageryLayer = { id: p.id, name: p.name, type: p.type, url: p.url }
  if (projection) layer.projection = projection
  if (p.category) layer.category = p.category
  if (p.overlay) layer.overlay = true
  if (p.best) layer.best = true
  if (p.min_zoom != null) layer.minZoom = p.min_zoom
  if (p.max_zoom != null) layer.maxZoom = p.max_zoom
  if (p.attribution?.text) {
    layer.attribution = { text: p.attribution.text, url: p.attribution.url }
  }
  if (p.start_date) layer.startDate = p.start_date
  if (p.end_date) layer.endDate = p.end_date
  if (geometry) layer.bboxes = bboxes(geometry)
  return layer
}

const require = createRequire(import.meta.url)
const source = require.resolve('@openstreetmap/editor-layer-index/imagery.geojson')
const { features } = JSON.parse(readFileSync(source, 'utf8')) as { features: EliFeature[] }
const layers = features.map(toLayer).filter((layer) => layer !== null)

const out = new URL('../src/data/imagery.json', import.meta.url)
mkdirSync(new URL('.', out), { recursive: true }) // src/ isn't there yet during the Docker install step
writeFileSync(out, `[\n${layers.map((layer) => JSON.stringify(layer)).join(',\n')}\n]\n`)
console.log(`wrote ${layers.length} of ${features.length} layers`)
