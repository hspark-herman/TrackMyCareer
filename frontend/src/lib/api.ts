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
  readonly status?: number
  /** Messages by field name, when the server rejected specific fields. */
  readonly errors: Record<string, string>

  constructor(message: string, status?: number, errors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return request<T>(path, { headers: { Accept: 'application/json' }, signal })
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return send<T>('POST', path, body)
}

export function apiPut<T>(path: string, body: unknown): Promise<T> {
  return send<T>('PUT', path, body)
}

export function apiDelete(path: string): Promise<void> {
  return request<void>(path, { method: 'DELETE', headers: { Accept: 'application/json' } })
}

function send<T>(method: 'POST' | 'PUT', path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError(FALLBACK_MESSAGE)
  }
  if (!response.ok) {
    // The server sends errors as ProblemDetail. The body is empty when only the dev proxy answered.
    const problem = (await response.json().catch(() => null)) as {
      detail?: string
      errors?: Record<string, string>
    } | null
    throw new ApiError(problem?.detail ?? FALLBACK_MESSAGE, response.status, problem?.errors)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
