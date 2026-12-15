import { getOsmServerUrl } from '@/components/TaskInfoPanel/taskUtils/osmUtils'

export interface OsmElementsToken {
  kind: 'osmElements'
  elements: Array<{ type: 'node' | 'way' | 'relation'; id: string }>
}

interface ViewportToken {
  kind: 'viewport'
  zoom: string
  lat: string
  lon: string
}

const ELEMENT_TYPES: Record<string, 'node' | 'way' | 'relation'> = {
  n: 'node',
  node: 'node',
  w: 'way',
  way: 'way',
  r: 'relation',
  rel: 'relation',
  relation: 'relation',
}

const OSM_ELEMENT_PATH = /^\/(node|way|relation)\/(\d+)$/
const OSM_VIEWPORT_PATH = /^\/#map=(\d+)\/(-?[\d.]+)\/(-?[\d.]+)$/

export const parseOsmShortCodeLink = (href: string): OsmElementsToken | ViewportToken | null => {
  const base = getOsmServerUrl()
  if (!href.startsWith(base)) return null
  const path = href.slice(base.length)

  const element = OSM_ELEMENT_PATH.exec(path)
  if (element) {
    return { kind: 'osmElements', elements: [{ type: ELEMENT_TYPES[element[1]], id: element[2] }] }
  }

  const viewport = OSM_VIEWPORT_PATH.exec(path)
  if (viewport) {
    return { kind: 'viewport', zoom: viewport[1], lat: viewport[2], lon: viewport[3] }
  }

  return null
}

const BARE_MENTION = /(^|\s)@([A-Za-z0-9_-]+)/g

const mentionLink = (name: string): string =>
  `[@${name}](${getOsmServerUrl()}/user/${encodeURIComponent(name)})`

export const linkifyShortCodes = (text: string): string =>
  text.replace(BARE_MENTION, (_, before: string, name: string) => before + mentionLink(name))
