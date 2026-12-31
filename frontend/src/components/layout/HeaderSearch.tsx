import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { SearchBox } from '@/components/SearchBox'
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

  return (
    <SearchBox
      label="공고 검색"
      placeholder="공고, 회사, 메모 검색"
      search={isOnList ? params.search : ''}
      isLive={isOnList}
      onSearch={search}
    />
  )
}
