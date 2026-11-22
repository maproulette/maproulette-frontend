import type { Feature } from 'geojson'

const gzip = (blob: Blob): Promise<Blob> =>
  new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob()

/** Prepares a request body for v3's PUT /challenges/:id/tasks endpoint */
const encodeTasks = (features: Feature[]): Promise<Blob> =>
  gzip(new Blob(features.map((f) => `${JSON.stringify(f)}\n`)))

/**
 * The task upload body for a GeoJSON file. v3 only takes NDJSON, so a
 * FeatureCollection (or a lone Feature) gets split into lines. Anything
 * else is sent as-is.
 */
export const taskUploadBody = async (file: File): Promise<Blob> => {
  let doc: { type?: unknown; features?: unknown }
  try {
    doc = JSON.parse(await file.text())
  } catch {
    // Most likely NDJSON
    return gzip(file)
  }
  if (doc?.type === 'FeatureCollection' && Array.isArray(doc.features)) {
    return encodeTasks(doc.features)
  }
  if (doc?.type === 'Feature') return encodeTasks([doc as Feature])
  return gzip(file)
}
