import { describe, expect, it } from 'vitest'
import {
  type ImageryLayer,
  imageryStyle,
  OSM_BRIGHT,
  osmBrightStyle,
} from '@/components/Map/imagery'
import { editorBackground, editorImagery, josmImageryCommand } from './editorImagery'

const ESRI: ImageryLayer = {
  id: 'EsriWorldImagery',
  name: 'Esri World Imagery',
  type: 'tms',
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{zoom}/{y}/{x}',
}
const esriStyle = imageryStyle(ESRI.id, [ESRI])
const CUSTOM = 'https://tiles.example/{z}/{x}/{y}.png'
const drawable = { imagery: null, drawable: true }

describe('editorImagery', () => {
  it('returns the imagery the task map currently shows', () => {
    expect(esriStyle && editorImagery(esriStyle, drawable)).toBe('EsriWorldImagery')
    expect(editorImagery(osmBrightStyle(), { imagery: OSM_BRIGHT, drawable: true })).toBeNull()
  })

  it("returns the challenge's imagery even when the map couldn't draw it", () => {
    expect(editorImagery(osmBrightStyle(), { imagery: 'Mapbox', drawable: false })).toBe('Mapbox')
  })

  it('returns null for OSM Bright', () => {
    expect(editorImagery(osmBrightStyle(), drawable)).toBeNull()
  })
})

describe('editorBackground', () => {
  it('passes an ELI id as is and a URL as a custom template', () => {
    expect(editorBackground('Bing')).toBe('Bing')
    expect(editorBackground(CUSTOM)).toBe(`custom:${CUSTOM}`)
  })
})

describe('josmImageryCommand', () => {
  const host = 'http://127.0.0.1:8111/'

  it("sends an ELI layer's own URL template, with the url last", () => {
    const command = josmImageryCommand(host, ESRI.id, [ESRI])
    const params = new URL(command ?? '').searchParams
    expect(Object.fromEntries(params)).toEqual({
      id: 'EsriWorldImagery',
      title: 'Esri World Imagery',
      type: 'tms',
      url: ESRI.url,
    })
    expect([...params.keys()].at(-1)).toBe('url')
  })

  it('sends a custom URL as tms, or wms when it has a bbox', () => {
    const tms = new URL(josmImageryCommand(host, CUSTOM, []) ?? '').searchParams
    expect(tms.get('type')).toBe('tms')
    const wms = new URL(josmImageryCommand(host, 'https://wms.example/?bbox={bbox}', []) ?? '')
    expect(wms.searchParams.get('type')).toBe('wms')
  })

  it("sends nothing for an id the catalog doesn't have", () => {
    expect(josmImageryCommand(host, 'Maxar-Standard', [ESRI])).toBeNull()
  })
})
