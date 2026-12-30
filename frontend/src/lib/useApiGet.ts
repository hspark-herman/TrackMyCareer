import { useCallback, useEffect, useState } from 'react'

import { apiGet, ApiError } from './api'

interface Result<T> {
  key: string
  data?: T
  error?: string
}

/**
 * Loads a path and loads it again when the path changes. The previous data stays available while the next
 * request runs, so lists do not flicker.
 */
export function useApiGet<T>(path: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  const key = `${attempt} ${path}`

  useEffect(() => {
    const controller = new AbortController()
    apiGet<T>(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({ key, error: error instanceof ApiError ? error.message : '데이터를 불러오지 못했습니다.' })
      })
    return () => controller.abort()
  }, [key, path])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const isLoading = result?.key !== key

  return { data: result?.data, error: isLoading ? undefined : result?.error, isLoading, retry }
}
