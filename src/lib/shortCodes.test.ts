import { describe, expect, it } from 'vitest'
import { linkifyShortCodes, parseOsmShortCodeLink } from './shortCodes.ts'

describe('parseOsmShortCodeLink', () => {
  it('reads an element link back into the element it points at', () => {
    expect(parseOsmShortCodeLink('https://www.openstreetmap.org/way/123')).toEqual({
      kind: 'osmElements',
      elements: [{ type: 'way', id: '123' }],
    })
  })

  it('reads a map link back into its viewport', () => {
    expect(parseOsmShortCodeLink('https://www.openstreetmap.org/#map=17/37.11/-126.99')).toEqual({
      kind: 'viewport',
      zoom: '17',
      lat: '37.11',
      lon: '-126.99',
    })
  })

  it('ignores other links', () => {
    for (const href of [
      'https://www.openstreetmap.org/user/someone',
      'https://example.org/way/123',
      'https://www.openstreetmap.org/way/123/history',
    ]) {
      expect(parseOsmShortCodeLink(href)).toBeNull()
    }
  })
})

describe('linkifyShortCodes', () => {
  it('links bare mentions to the OSM user page', () => {
    expect(linkifyShortCodes('hi @abc')).toBe('hi [@abc](https://www.openstreetmap.org/user/abc)')
  })

  it('leaves email addresses alone', () => {
    expect(linkifyShortCodes('write to someone@example.org')).toBe('write to someone@example.org')
  })

  it('leaves the retired short codes as written', () => {
    const text = '[@example user] [w1] [v17/1/2] [copyable "x"] {{{copyable "y"}}}'
    expect(linkifyShortCodes(text)).toBe(text)
  })
})
