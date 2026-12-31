import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

import { APPLICATION_STATUSES, type ApplicationStatus } from './types'

const PAGE_SIZE = 10

export type JobSort = 'deadline,asc' | 'deadline,desc' | 'archivedAt,desc' | 'archivedAt,asc'

/** The ways to sort each list. The first one is the default. */
export const JOB_SORTS: Record<'active' | 'archived', JobSort[]> = {
  active: ['deadline,asc', 'deadline,desc'],
  archived: ['archivedAt,desc', 'archivedAt,asc'],
}

export interface JobListParams {
  search: string
  status: ApplicationStatus | null
  /** Lists only archived jobs, whatever their status. */
  archived: boolean
  sort: JobSort
  /** Starts at 1, unlike the API. */
  page: number
}

/** Keeps the list's search, filter, sort, and page in the URL, so going back or reloading restores them. */
export function useJobListParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parse(searchParams)

  const update = useCallback(
    (changes: Partial<JobListParams>, options?: { replace?: boolean }) => {
      setSearchParams((current) => {
        // Any change other than the page itself goes back to the first page.
        const next = { ...parse(current), page: 1, ...changes }
        const result = new URLSearchParams()
        if (next.search) result.set('search', next.search)
        if (next.archived) result.set('archived', 'true')
        else if (next.status) result.set('status', next.status)
        // A sort of the other list falls back to the default.
        const sort = findSort(next.sort, next.archived)
        if (sort !== findSort(null, next.archived)) result.set('sort', sort)
        if (next.page > 1) result.set('page', String(next.page))
        return result
      }, options)
    },
    [setSearchParams],
  )

  return { params, update }
}

function parse(searchParams: URLSearchParams): JobListParams {
  const page = searchParams.get('page') ?? ''
  const archived = searchParams.get('archived') === 'true'
  return {
    search: searchParams.get('search')?.trim() ?? '',
    status: APPLICATION_STATUSES.find((status) => status === searchParams.get('status')) ?? null,
    archived,
    sort: findSort(searchParams.get('sort'), archived),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  }
}

function findSort(value: string | null, archived: boolean): JobSort {
  const sorts = JOB_SORTS[archived ? 'archived' : 'active']
  return sorts.find((sort) => sort === value) ?? sorts[0]
}

export function toJobsPath({ search, status, archived, sort, page }: JobListParams): string {
  const query = new URLSearchParams({ sort, page: String(page - 1), size: String(PAGE_SIZE) })
  if (search) query.set('search', search)
  if (archived) query.set('archived', 'true')
  else if (status) query.set('status', status)
  return `/api/jobs?${query}`
}

export function toStatusCountsPath(search: string): string {
  return search ? `/api/jobs/status-counts?${new URLSearchParams({ search })}` : '/api/jobs/status-counts'
}
