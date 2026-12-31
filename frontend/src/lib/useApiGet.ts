import { useCallback, useEffect, useState } from 'react'

import { apiGet, ApiError } from './api'

interface Result<T> {
  key: string
  data?: T
  error?: ApiError
}

/**
 * Loads a path and loads it again when the path changes. The previous data stays available while the next
 * request runs, so lists do not flicker. A null path loads nothing.
 */
export function useApiGet<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  const key = `${attempt} ${path}`

  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    apiGet<T>(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({ key, error: error instanceof ApiError ? error : new ApiError('데이터를 불러오지 못했습니다.') })
      })
    return () => controller.abort()
  }, [key, path])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const isLoading = path !== null && result?.key !== key
  const data = path === null ? undefined : result?.data

  return { data, error: isLoading || path === null ? undefined : result?.error, isLoading, retry }
}
