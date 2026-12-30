import { useCallback, useEffect, useState } from 'react'

import { apiGet, ApiError } from '@/lib/api'

import type { Dashboard } from './types'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; dashboard: Dashboard }

export function useDashboard() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    apiGet<Dashboard>('/api/dashboard', controller.signal)
      .then((dashboard) => setState({ status: 'success', dashboard }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setState({
          status: 'error',
          message: error instanceof ApiError ? error.message : '대시보드를 불러오지 못했습니다.',
        })
      })
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  return { state, retry }
}
