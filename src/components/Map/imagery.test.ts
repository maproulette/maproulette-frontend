import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { type ImageryLayer, imageryStyle, templateTiles } from './imagery'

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
