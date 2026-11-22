import { HTTPError } from 'ky'

// For NDJSON uploads, line and key say which feature is bad, and pointer
// points into that feature rather than the whole body.
interface ProblemEntry {
  message: string
  pointer?: string
  parameter?: string
  line?: number
  key?: string
}

/** The RFC 9457 problem document that v3 sends with every error. */
export interface Problem {
  type: string
  title: string
  status: number
  detail?: string
  errors?: ProblemEntry[]
  request_id?: string
}

export class ProblemError extends HTTPError {
  readonly problem: Problem

  constructor(error: HTTPError, problem: Problem) {
    super(error.response, error.request, error.options)
    this.name = 'ProblemError'
    this.problem = problem
  }
}

/**
 * The message the backend sent with a failed request, if it sent one. v3
 * sends a problem document, and v2 sends `{status: "KO", message: "..."}`.
 */
export const getApiErrorMessage = async (error: unknown): Promise<string | undefined> => {
  if (error instanceof ProblemError) return error.problem.detail ?? error.problem.title
  if (!(error instanceof HTTPError)) return undefined

  try {
    const body = await error.response.clone().json()
    return typeof body?.message === 'string' ? body.message : undefined
  } catch {
    return undefined
  }
}

/**
 * The message to show a user for a failed request: the backend's `{status: "KO",
 * message}` body when it sends one, the error's own message when it was raised by
 * our own code, and `fallback` otherwise — ky's own HTTPError message is just
 * "Request failed with status code 400 Bad Request", which tells a user nothing.
 */
export const getErrorMessage = async (error: unknown, fallback: string): Promise<string> => {
  const apiMessage = await getApiErrorMessage(error)
  if (apiMessage) return apiMessage
  if (error instanceof Error && !(error instanceof HTTPError)) return error.message
  return fallback
}

/** Whether a failed request was refused because what it saves clashes with something stored. */
export const isConflictError = (error: unknown): boolean =>
  error instanceof HTTPError && error.response.status === 409

/** Whether a lock request was refused because another user holds the task. */
export const isLockedByAnotherUser = (error: unknown): boolean =>
  error instanceof HTTPError && error.response.status === 403

/** The lock a user already holds elsewhere, as returned by a 409 lock-conflict response. */
export interface LockConflictInfo {
  lockedTaskId: number
  parentName?: string | null
  bundledTasks?: number[] | null
  startedAt?: string | null
  message?: string
}

/**
 * Extracts the `{status: "Conflict", lockedTaskId, ...}` body the backend sends when a
 * task/bundle lock request is rejected because the user already holds a different lock
 * (one active edit lock per user). Returns undefined for any other error, including a
 * plain 409 without a `lockedTaskId`.
 */
export const getLockConflictInfo = async (
  error: unknown
): Promise<LockConflictInfo | undefined> => {
  if (!(error instanceof HTTPError) || error.response.status !== 409) return undefined

  try {
    const body = await error.response.clone().json()
    if (typeof body?.lockedTaskId !== 'number') return undefined
    return {
      lockedTaskId: body.lockedTaskId,
      parentName: body.parentName ?? null,
      bundledTasks: body.bundledTasks ?? null,
      startedAt: body.startedAt ?? null,
      message: typeof body.message === 'string' ? body.message : undefined,
    }
  } catch {
    return undefined
  }
}

/** Describes the lock a user already holds elsewhere, as returned on a 409 conflict. */
export interface LockConflict {
  lockedTaskId: number
  parentName?: string
  bundledTasks: number[]
  startedAt?: string
}

/**
 * A user may only hold one active edit lock at a time. Locking a task (or creating/updating
 * a bundle) while already holding a different lock returns 409 with details of that lock, so
 * the UI can offer to release it and retry. Returns undefined for any other kind of error.
 */
export const getLockConflict = async (error: unknown): Promise<LockConflict | undefined> => {
  const info = await getLockConflictInfo(error)
  if (!info) return undefined
  return {
    lockedTaskId: info.lockedTaskId,
    parentName: info.parentName ?? undefined,
    bundledTasks: info.bundledTasks ?? [],
    startedAt: info.startedAt ?? undefined,
  }
}
