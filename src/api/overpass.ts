import type { OverpassResponse } from '@/lib/overpassTasks'

export const DEFAULT_OVERPASS_URL = 'https://overpass-api.de/api/interpreter'

export class OverpassError extends Error {
  /**
   * - query: Overpass rejected the query (syntax or static errors)
   * - runtime: the query started but failed partway, e.g. it timed out
   * - busy: rate limited, or the server is overloaded
   * - http: any other unexpected response
   */
  readonly kind: 'query' | 'runtime' | 'busy' | 'http'
  /** Messages from Overpass, in English, as it wrote them. */
  readonly details: string[]
  readonly status?: number

  constructor(kind: OverpassError['kind'], details: string[], status?: number) {
    super(`Overpass ${kind} error${status ? ` (HTTP ${status})` : ''}: ${details.join('; ')}`)
    this.kind = kind
    this.details = details
    this.status = status
  }
}

// Overpass reports query errors as an HTML page with one <p> per error, each
// starting with a red "Error" label.
export const parseErrorPage = (html: string): string[] =>
  [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('p')]
    .filter((p) => p.querySelector('strong')?.textContent === 'Error')
    .map((p) => (p.textContent ?? '').replace(/^Error:\s*/, '').trim())

export const runQuery = async (
  url: string,
  query: string,
  signal?: AbortSignal
): Promise<OverpassResponse> => {
  const response = await fetch(url, {
    method: 'POST',
    body: new URLSearchParams({ data: query }),
    signal,
  })
  // Overpass answers with 429 when rate limiting, and its load balancers
  // with 502-504 when every server is overloaded.
  if ([429, 502, 503, 504].includes(response.status)) {
    throw new OverpassError('busy', [], response.status)
  }
  if (response.status === 400) {
    const details = parseErrorPage(await response.text())
    throw new OverpassError('query', details, response.status)
  }
  if (!response.ok) {
    throw new OverpassError('http', [response.statusText].filter(Boolean), response.status)
  }
  const data = (await response.json()) as OverpassResponse
  // Overpass sends a 200 even when a query fails at runtime, with whatever
  // it had output so far plus a remark. Partial results would make a
  // misleading task set, so treat it as a failure.
  if (data.remark?.includes('error')) throw new OverpassError('runtime', [data.remark])
  return data
}
