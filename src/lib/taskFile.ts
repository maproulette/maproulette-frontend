import type { Feature } from 'geojson'

const gzip = (blob: Blob): Promise<Blob> =>
  new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob()

/** Prepares a request body for v3's PUT /challenges/:id/tasks endpoint */
export const encodeTasks = (features: Feature[]): Promise<Blob> =>
  gzip(new Blob(features.map((f) => `${JSON.stringify(f)}\n`)))

const parse = (text: string): { type?: unknown; features?: unknown } | undefined => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

// The features of a FeatureCollection or a lone Feature, or undefined for
// anything else (most likely NDJSON)
const documentFeatures = (text: string): Feature[] | undefined => {
  const doc = parse(text)
  if (doc?.type === 'FeatureCollection' && Array.isArray(doc.features)) return doc.features
  if (doc?.type === 'Feature') return [doc as Feature]
  return undefined
}

/**
 * The task upload body for a GeoJSON file. v3 only takes NDJSON, so a
 * FeatureCollection (or a lone Feature) gets split into lines. Anything
 * else is sent as-is.
 */
export const taskUploadBody = async (file: File): Promise<Blob> => {
  const features = documentFeatures(await file.text())
  return features ? encodeTasks(features) : gzip(file)
}

export const setsPriorities = (features: Feature[]): boolean =>
  features.some((f) => f.properties?.['mr:priority'] !== undefined)

/**
 * The features in a GeoJSON file, for a preview. Lines that aren't features
 * are skipped, since v3 reports those properly when the file's uploaded.
 */
export const previewFeatures = async (file: File): Promise<Feature[]> => {
  const text = await file.text()
  return (
    documentFeatures(text) ??
    (text
      .split('\n')
      .map(parse)
      .filter((item) => item?.type === 'Feature') as Feature[])
  )
}
