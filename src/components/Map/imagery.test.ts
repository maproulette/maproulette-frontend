import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Bbox2D } from '@/types/Map'
import {
  type ImageryLayer,
  imageryStyle,
  pickableLayers,
  searchLayers,
  templateProblem,
  templateTiles,
} from './imagery'

describe('templateTiles', () => {
  it.each([
    ['https://t/{z}/{x}/{y}.png', ['https://t/{z}/{x}/{y}.png']],
    ['https://t/{zoom}/{x}/{y}.png', ['https://t/{z}/{x}/{y}.png']],
    ['https://t/a{quadkey}.jpeg', ['https://t/a{quadkey}.jpeg']],
    [
      'https://{switch:a,b}.t/{zoom}/{x}/{y}.png',
      ['https://a.t/{z}/{x}/{y}.png', 'https://b.t/{z}/{x}/{y}.png'],
    ],
    [
      'https://{s}.t/{z}/{x}/{y}.png',
      ['https://a.t/{z}/{x}/{y}.png', 'https://b.t/{z}/{x}/{y}.png', 'https://c.t/{z}/{x}/{y}.png'],
    ],
    [
      'https://t/wmts?TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',
      ['https://t/wmts?TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'],
    ],
  ])('translates %s', (template, tiles) => {
    expect(templateTiles(template)).toEqual({ tiles })
  })

  it('flips y with the tms scheme', () => {
    expect(templateTiles('https://t/{zoom}/{x}/{-y}.png')).toEqual({
      tiles: ['https://t/{z}/{x}/{y}.png'],
      scheme: 'tms',
    })
  })

  it('fills in a WMS request for Web Mercator tiles', () => {
    expect(
      templateTiles('https://t/wms?CRS={proj}&WIDTH={width}&HEIGHT={height}&BBOX={bbox}')
    ).toEqual({
      tiles: ['https://t/wms?CRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}'],
    })
    expect(templateTiles('https://t/export?bboxSR={wkid}&bbox={bbox}', 'EPSG:102100')).toEqual({
      tiles: ['https://t/export?bboxSR=102100&bbox={bbox-epsg-3857}'],
    })
  })

  it('refuses a template that needs an API key', () => {
    expect(templateTiles('https://t/{zoom}/{x}/{y}.png?key={apikey}')).toBeNull()
  })
})

describe('imageryStyle', () => {
  const layer = (overrides: Partial<ImageryLayer>): ImageryLayer => ({
    id: 'Example',
    name: 'Example imagery',
    type: 'tms',
    url: 'https://t/{zoom}/{x}/{y}.png',
    ...overrides,
  })

  it('draws a tile template on its own', () => {
    const style = imageryStyle('https://t/{z}/{x}/{y}.png', [])
    expect(style?.sources.imagery).toMatchObject({ tiles: ['https://t/{z}/{x}/{y}.png'] })
  })

  it('looks an ELI id up in the catalog', () => {
    const style = imageryStyle('Example', [
      layer({ maxZoom: 19, attribution: { text: 'A & B', url: 'https://example.com' } }),
    ])
    expect(style?.name).toBe('Example imagery')
    expect(style?.sources.imagery).toEqual({
      type: 'raster',
      tileSize: 256,
      tiles: ['https://t/{z}/{x}/{y}.png'],
      maxzoom: 19,
      attribution: '<a href="https://example.com" target="_blank" rel="noopener">A &amp; B</a>',
    })
  })

  it('uses the bundled Bing style, since ELI has no tile URL for Bing', () => {
    expect(imageryStyle('Bing', [layer({ id: 'Bing', type: 'bing' })])?.name).toBe('Bing Aerial')
  })

  it("is null for an id ELI doesn't have, or a layer that needs a key", () => {
    expect(imageryStyle('Gone', [layer({})])).toBeNull()
    expect(
      imageryStyle('Example', [layer({ url: 'https://t/{zoom}/{x}/{y}?key={apikey}' })])
    ).toBeNull()
  })

  it('draws every catalog layer except those that need a key', () => {
    const catalog: ImageryLayer[] = JSON.parse(
      readFileSync(new URL('../../data/imagery.json', import.meta.url), 'utf8')
    )
    const undrawable = catalog
      .filter((l) => l.type !== 'bing' && !imageryStyle(l.id, catalog))
      .filter((l) => !l.url.includes('{apikey}'))
    expect(undrawable.map((l) => l.id)).toEqual([])
  })
})

describe('pickableLayers', () => {
  const layer = (id: string, overrides: Partial<ImageryLayer> = {}): ImageryLayer => ({
    id,
    name: id,
    type: 'tms',
    url: 'https://t/{zoom}/{x}/{y}.png',
    ...overrides,
  })
  const seattle: Bbox2D = [-122.5, 47.4, -122.2, 47.8]
  const ids = (layers: ImageryLayer[]) => layers.map((l) => l.id)

  it('offers worldwide layers and those whose box meets the tasks', () => {
    const catalog = [
      layer('World'),
      layer('King', { bboxes: [[-122.6, 47.0, -121.0, 47.8]] }),
      layer('Paris', { bboxes: [[2.2, 48.8, 2.5, 48.9]] }),
    ]
    expect(ids(pickableLayers(catalog, seattle))).toEqual(['King', 'World'])
    expect(ids(pickableLayers(catalog, null))).toHaveLength(3)
  })

  it('leaves out overlays and layers that need a key, but keeps Bing', () => {
    const catalog = [
      layer('Labels', { overlay: true }),
      layer('Mapbox', { url: 'https://t/{zoom}/{x}/{y}?access_token={apikey}' }),
      layer('Bing', { type: 'bing', url: 'https://www.bing.com/maps' }),
    ]
    expect(ids(pickableLayers(catalog, null))).toEqual(['Bing'])
  })

  it('puts the layers covering more of the tasks first', () => {
    const catalog = [
      layer('Half', { bboxes: [[-122.5, 47.4, -122.35, 47.8]] }),
      layer('World'),
      layer('All', { bboxes: [[-123, 47, -122, 48]] }),
    ]
    expect(ids(pickableLayers(catalog, seattle))).toEqual(['All', 'World', 'Half'])
  })

  it("breaks ties with ELI's best, then sharpness (to zoom 19), then the newest", () => {
    const catalog = [
      layer('Blurry', { maxZoom: 14, endDate: '2025' }),
      layer('Undated', { maxZoom: 22 }),
      layer('Old', { maxZoom: 20, bboxes: [seattle], endDate: '2015' }),
      layer('New', { maxZoom: 19, bboxes: [seattle], endDate: '2021-06' }),
      layer('Best', { best: true }),
    ]
    expect(ids(pickableLayers(catalog, seattle))).toEqual([
      'Best',
      'New',
      'Old',
      'Undated',
      'Blurry',
    ])
  })

  it('judges a layer with far-apart parts by its parts, not the box around them all', () => {
    const france: Bbox2D[] = [
      [-5, 42, 8, 51],
      [-61.8, 14.4, -60.8, 14.9],
      [55.2, -21.4, 55.8, -20.9],
    ]
    expect(ids(pickableLayers([layer('France', { bboxes: france })], seattle))).toEqual([])
  })

  it('adds up the parts that cover the tasks', () => {
    const halves: Bbox2D[] = [
      [-122.5, 47.4, -122.35, 47.8],
      [-122.35, 47.4, -122.2, 47.8],
    ]
    const catalog = [layer('Halves', { bboxes: halves }), layer('Half', { bboxes: [halves[0]] })]
    expect(ids(pickableLayers(catalog, seattle))).toEqual(['Halves', 'Half'])
  })

  it('offers layers containing tasks that all sit at one point', () => {
    const point: Bbox2D = [-122.3, 47.6, -122.3, 47.6]
    const catalog = [
      layer('In', { bboxes: [seattle] }),
      layer('Out', { bboxes: [[2.2, 48.8, 2.5, 48.9]] }),
    ]
    expect(ids(pickableLayers(catalog, point))).toEqual(['In'])
  })
})

describe('searchLayers', () => {
  it('matches every word of the query against the name or id', () => {
    const catalog: ImageryLayer[] = [
      { id: 'King_WA_2021', name: 'King County Orthoimagery 2021', type: 'tms', url: '' },
      { id: 'Kitsap_2021', name: 'Kitsap County 2021', type: 'tms', url: '' },
    ]
    const ids = (query: string) => searchLayers(catalog, query).map((l) => l.id)
    expect(ids('county 2021 king')).toEqual(['King_WA_2021'])
    expect(ids('kitsap_')).toEqual(['Kitsap_2021'])
    expect(ids('  ')).toHaveLength(2)
  })
})

describe('templateProblem', () => {
  it.each([
    ['https://t/{z}/{x}/{y}.png', null],
    ['https://t/a{quadkey}.jpeg', null],
    ['https://t/wms?BBOX={bbox}&WIDTH={width}', null],
    ['http://t/{z}/{x}/{y}.png', 'notHttps'],
    ['https:///{z}/{x}/{y}.png', 'notHttps'],
    ['https://t/{z}/{x}/{y}.png ', 'notHttps'],
    ['https://t/{z}/{x}.png', 'noPlaceholders'],
  ])('%s: %s', (template, problem) => {
    expect(templateProblem(template)).toBe(problem)
  })
})
