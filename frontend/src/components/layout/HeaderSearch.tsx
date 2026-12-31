import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { JobSearchBox } from '@/features/jobs/JobSearchBox'
import { useJobListParams } from '@/features/jobs/useJobListParams'

/** Searches jobs. On the list it filters while typing, and elsewhere Enter opens the list with the results. */
export function HeaderSearch() {
  const isOnList = useLocation().pathname === '/jobs'
  const navigate = useNavigate()
  const { params, update } = useJobListParams()

  const search = useCallback(
    (value: string) => {
      if (isOnList) update({ search: value }, { replace: true })
      else if (value) void navigate(`/jobs?${new URLSearchParams({ search: value })}`)
    },
    [isOnList, navigate, update],
  )

  return <JobSearchBox search={isOnList ? params.search : ''} isLive={isOnList} onSearch={search} />
}
