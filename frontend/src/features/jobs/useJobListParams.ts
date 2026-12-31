import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

import { WORK_TYPE_LABELS } from './labels'
import { APPLICATION_STATUSES, type ApplicationStatus } from './types'
import { DEADLINE_LABELS, filtersOf, type JobFilters } from './useJobFilterOptions'

const PAGE_SIZE = 10

export type JobSort = 'deadline,asc' | 'deadline,desc' | 'archivedAt,desc' | 'archivedAt,asc' | 'savedAt,desc' | 'savedAt,asc'

export type JobListView = 'active' | 'archived' | 'drafts'

/** The ways to sort each list. The first one is the default. */
export const JOB_SORTS: Record<JobListView, JobSort[]> = {
  active: ['deadline,asc', 'deadline,desc'],
  archived: ['archivedAt,desc', 'archivedAt,asc'],
  drafts: ['savedAt,desc', 'savedAt,asc'],
}

export interface JobListParams extends JobFilters {
  search: string
  status: ApplicationStatus | null
  /** Lists only archived jobs, whatever their status. */
  archived: boolean
  /** Lists drafts instead of jobs. */
  drafts: boolean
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
        if (next.drafts) result.set('drafts', 'true')
        else if (next.archived) result.set('archived', 'true')
        else if (next.status) result.set('status', next.status)
        for (const [name, value] of Object.entries(toFilterQuery(next, 'company'))) result.set(name, value)
        // A sort of the other list falls back to the default.
        const sort = findSort(next.sort, viewOf(next))
        if (sort !== findSort(null, viewOf(next))) result.set('sort', sort)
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
  const drafts = searchParams.get('drafts') === 'true'
  const archived = !drafts && searchParams.get('archived') === 'true'
  return {
    search: searchParams.get('search')?.trim() ?? '',
    status: APPLICATION_STATUSES.find((status) => status === searchParams.get('status')) ?? null,
    ...parseFilters(searchParams),
    archived,
    drafts,
    sort: findSort(searchParams.get('sort'), viewOf({ archived, drafts })),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  }
}

function parseFilters(searchParams: URLSearchParams): JobFilters {
  const company = searchParams.get('company') ?? ''
  return {
    companyId: /^[1-9]\d{0,14}$/.test(company) ? company : '',
    source: searchParams.get('source') ?? '',
    workType: findKey(WORK_TYPE_LABELS, searchParams.get('workType')),
    location: searchParams.get('location')?.trim() ?? '',
    deadline: findKey(DEADLINE_LABELS, searchParams.get('deadline')),
  }
}

function findKey<K extends string>(labels: Record<K, string>, value: string | null): K | '' {
  return (Object.keys(labels) as K[]).find((key) => key === value) ?? ''
}

/** The filters that are set. The URL of the page and the API have other names for the company. */
function toFilterQuery(filters: JobFilters, companyName: 'company' | 'companyId'): Record<string, string> {
  const { companyId, ...rest } = filtersOf(filters)
  return Object.fromEntries(Object.entries({ [companyName]: companyId, ...rest }).filter(([, value]) => value))
}

export function viewOf({ archived, drafts }: Pick<JobListParams, 'archived' | 'drafts'>): JobListView {
  return drafts ? 'drafts' : archived ? 'archived' : 'active'
}

function findSort(value: string | null, view: JobListView): JobSort {
  const sorts = JOB_SORTS[view]
  return sorts.find((sort) => sort === value) ?? sorts[0]
}

export function toJobsPath(params: JobListParams): string {
  return `/api/jobs?${toListQuery(params, { page: String(params.page - 1), size: String(PAGE_SIZE) })}`
}

/** The CSV file of the same jobs, across all pages. */
export function toExportPath(params: JobListParams): string {
  return `/api/jobs/export?${toListQuery(params)}`
}

function toListQuery(params: JobListParams, page: Record<string, string> = {}): URLSearchParams {
  const { search, status, archived, sort } = params
  const query = new URLSearchParams({ sort, ...page, ...toFilterQuery(params, 'companyId') })
  if (search) query.set('search', search)
  if (archived) query.set('archived', 'true')
  else if (status) query.set('status', status)
  return query
}

/** The counts of the tabs, for the same search and filters as the list. */
export function toStatusCountsPath(params: JobListParams): string {
  const query = new URLSearchParams(toFilterQuery(params, 'companyId'))
  if (params.search) query.set('search', params.search)
  return query.size ? `/api/jobs/status-counts?${query}` : '/api/jobs/status-counts'
}
