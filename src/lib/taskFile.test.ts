import type { Feature } from 'geojson'
import { describe, expect, it } from 'vitest'
import { taskUploadBody } from './taskFile.ts'

const feature = (id: string): Feature => ({
  type: 'Feature',
  id,
  geometry: { type: 'Point', coordinates: [1, 2] },
  properties: {},
})

const gunzip = (body: Blob) =>
  new Response(body.stream().pipeThrough(new DecompressionStream('gzip'))).text()

const upload = async (text: string) => gunzip(await taskUploadBody(new File([text], 'x.geojson')))

describe('taskUploadBody', () => {
  it('splits a FeatureCollection into lines', async () => {
    const features = [feature('way/1'), feature('way/2')]
    const text = JSON.stringify({ type: 'FeatureCollection', features }, null, 2)
    await expect(upload(text)).resolves.toBe(
      `${JSON.stringify(features[0])}\n${JSON.stringify(features[1])}\n`
    )
  })

  it('sends NDJSON as it is', async () => {
    const text = `${JSON.stringify(feature('a'))}\n\n${JSON.stringify(feature('b'))}`
    await expect(upload(text)).resolves.toBe(text)
  })
})
