import { useCallback } from 'react'
import { useLocation, useSearchParams } from 'react-router'

export const JOB_TABS = ['overview', 'description', 'cover', 'interviews', 'notes'] as const

export type JobTab = (typeof JOB_TABS)[number]

/** Keeps the open tab in the URL, so that reloading and links open the same one. */
export function useJobTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  // Holds the filters of the list to go back to.
  const { state } = useLocation()

  const tab = JOB_TABS.find((name) => name === searchParams.get('tab')) ?? 'overview'
  const setTab = useCallback(
    (next: JobTab) => setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true, state }),
    [setSearchParams, state],
  )
  return { tab, setTab }
}
