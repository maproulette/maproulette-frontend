import ky, { type AfterResponseHook } from 'ky'
import { type Problem, ProblemError } from '@/lib/apiError'

export const apiBaseUrl = (window.env.VITE_API_BASE_URL || 'http://127.0.0.1:9000').replace(
  /\/+$/,
  ''
)

let unauthorizedHandler: (() => void) | undefined

/** Set a function to be called whenever an API request is rejected with HTTP 401. */
export const setUnauthorizedHandler = (handler: (() => void) | undefined) => {
  unauthorizedHandler = handler
}

const onUnauthorized: AfterResponseHook = (_request, _options, response) => {
  if (response.status === 401) unauthorizedHandler?.()
}

export const apiV3Request = ky.create({
  prefixUrl: `${apiBaseUrl}/api/v3`,
  credentials: 'include',
  timeout: 60000,
  retry: {
    limit: 0,
  },
  hooks: {
    afterResponse: [onUnauthorized],
    beforeError: [
      async (error) => {
        if (!error.response.headers.get('content-type')?.startsWith('application/problem+json')) {
          return error
        }
        const problem = (await error.response.clone().json()) as Problem
        return new ProblemError(error, problem)
      },
    ],
  },
})

export const apiRequest = ky.extend({
  prefixUrl: apiBaseUrl,
  credentials: 'include',
  timeout: 60000,
  retry: {
    limit: 0,
  },
  hooks: {
    beforeRequest: [
      (request) => {
        // Don't clobber Content-Type already set by ky (for json bodies) or by
        // the Request constructor (for FormData/URLSearchParams, which carries
        // the multipart boundary). Overwriting either breaks the body.
        if (!request.headers.has('content-type')) {
          request.headers.set('Content-Type', 'application/json')
        }
      },
    ],
    afterResponse: [onUnauthorized],
  },
})

export const convertParamsToSearchParams = (
  params: Record<
    string,
    | string
    | number
    | boolean
    | Record<string, string | number | boolean>
    | Array<string | number | boolean>
    | null
    | undefined
  >
): Record<string, string | number | boolean> => {
  const searchParams: Record<string, string | number | boolean> = {}

  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined) {
      return
    }

    if (typeof value === 'string') {
      searchParams[key] = value
    } else if (typeof value === 'number') {
      searchParams[key] = value
    } else if (typeof value === 'boolean') {
      searchParams[key] = value
    } else if (Array.isArray(value)) {
      searchParams[key] = value.map((item) => item.toString()).join(',')
    } else if (typeof value === 'object') {
      searchParams[key] = JSON.stringify(value)
    }
  })

  return searchParams
}
