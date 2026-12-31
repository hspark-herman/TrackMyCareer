import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'

import { FailureToast } from '@/components/FailureToast'
import { ApiError, apiPut } from '@/lib/api'
import { DEFAULT_SETTINGS, type Settings } from '@/lib/settings'
import type { Failure } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'
import { SettingsContext } from '@/lib/useSettings'

/** Loads and saves the settings for all pages. A failure to save is shown here, since the page may be left by then. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const { data: loaded, error, retry } = useApiGet<Settings>('/api/settings')
  /** What the server answered to the last change, until the settings are loaded again. */
  const [saved, setSaved] = useState<{ loaded?: Settings; settings: Settings }>()
  /** Changes that the server does not have yet, in their order. */
  const [changes, setChanges] = useState<Partial<Settings>[]>([])
  const [failure, setFailure] = useState<Failure>()
  /** Ends with what the server has after every change so far. Each request replaces all settings, so they take turns. */
  const queue = useRef<Promise<Settings>>(null)

  const stored = saved && saved.loaded === loaded ? saved.settings : (loaded ?? DEFAULT_SETTINGS)
  const settings = changes.reduce<Settings>((current, change) => ({ ...current, ...change }), stored)

  async function save(change: Partial<Settings>): Promise<boolean> {
    setFailure(undefined)
    setChanges((current) => [...current, change])
    const before = queue.current ?? Promise.resolve(stored)
    const request = before.then((current) => apiPut<Settings>('/api/settings', { ...current, ...change }))
    queue.current = request.catch(() => before)
    try {
      const next = await request
      setSaved({ loaded, settings: next })
      return true
    } catch (reason) {
      if (!(reason instanceof ApiError)) throw reason
      setFailure({
        title: '설정을 저장하지 못했습니다',
        description: '이전 값으로 되돌렸습니다.',
        message: Object.values(reason.errors)[0] ?? reason.message,
        retry: () => void save(change),
      })
      return false
    } finally {
      setChanges((current) => current.filter((other) => other !== change))
    }
  }

  function reload() {
    queue.current = null
    retry()
  }

  // The server may be back when the next page opens.
  const { pathname } = useLocation()
  const hasFailed = useRef(false)
  useLayoutEffect(() => {
    hasFailed.current = error !== undefined
  })
  useEffect(() => {
    if (hasFailed.current) retry()
  }, [pathname, retry])

  return (
    <SettingsContext value={{ settings, isPending: !loaded && !error, error, reload, save }}>
      {children}
      <FailureToast failure={failure} onClose={() => setFailure(undefined)} />
    </SettingsContext>
  )
}
