const FALLBACK_MESSAGE = '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'

/** A page of a list. The page number starts at 0. */
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** Carries a Korean message that can be shown to the user as is. */
export class ApiError extends Error {
  /** Missing when the server could not be reached. */
  readonly status?: number
  /** Messages by field name, when the server rejected specific fields. */
  readonly errors: Record<string, string>

  constructor(message: string, status?: number, errors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }

  get isUnreachable(): boolean {
    return this.status === undefined
  }
}

export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return request<T>(path, { headers: { Accept: 'application/json' }, signal })
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return send<T>('POST', path, JSON.stringify(body))
}

/** Sends text that is JSON already, such as the content of a file. */
export function apiPostText<T>(path: string, json: string): Promise<T> {
  return send<T>('POST', path, json)
}

export function apiPut<T>(path: string, body: unknown): Promise<T> {
  return send<T>('PUT', path, JSON.stringify(body))
}

export function apiDelete(path: string): Promise<void> {
  return request<void>(path, { method: 'DELETE', headers: { Accept: 'application/json' } })
}

/** Loads a file, with the name that the server gives it. Only CSV files have a number of rows. */
export async function apiDownload(path: string): Promise<{ blob: Blob; fileName?: string; rowCount: number }> {
  const response = await fetchOk(path, { headers: { Accept: 'application/json' } })
  const fileName = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]
  try {
    return { blob: await response.blob(), fileName, rowCount: Number(response.headers.get('X-Row-Count')) }
  } catch {
    // The connection was lost halfway.
    throw new ApiError(FALLBACK_MESSAGE)
  }
}

function send<T>(method: 'POST' | 'PUT', path: string, body: string): Promise<T> {
  return request<T>(path, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body,
  })
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetchOk(path, init)
  if (response.status === 204) return undefined as T
  try {
    return (await response.json()) as T
  } catch (error) {
    if (init.signal?.aborted) throw error
    // The connection was lost halfway.
    throw new ApiError(FALLBACK_MESSAGE)
  }
}

async function fetchOk(path: string, init: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError(FALLBACK_MESSAGE)
  }
  if (!response.ok) {
    // The server sends errors as ProblemDetail.
    const problem = (await response.json().catch(() => null)) as {
      detail?: string
      errors?: Record<string, string>
    } | null
    // Without a body, only the dev proxy answered.
    if (!problem && response.status >= 500) throw new ApiError(FALLBACK_MESSAGE)
    throw new ApiError(problem?.detail ?? FALLBACK_MESSAGE, response.status, problem?.errors)
  }
  return response
}
