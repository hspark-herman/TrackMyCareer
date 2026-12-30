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

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, { headers: { Accept: 'application/json' }, signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(FALLBACK_MESSAGE)
  }
  if (!response.ok) {
    // The server sends errors as ProblemDetail. The body is empty when only the dev proxy answered.
    const problem = (await response.json().catch(() => null)) as { detail?: string } | null
    throw new ApiError(problem?.detail ?? FALLBACK_MESSAGE, response.status)
  }
  return (await response.json()) as T
}
