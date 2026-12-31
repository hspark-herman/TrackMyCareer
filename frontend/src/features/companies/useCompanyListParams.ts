import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

export const COMPANY_SORTS = ['recent', 'name', 'jobs', 'deadline'] as const

export type CompanySort = (typeof COMPANY_SORTS)[number]

export const COMPANY_FILTERS = ['active', 'interviewing', 'dueSoon', 'noJobs'] as const

export type CompanyFilter = (typeof COMPANY_FILTERS)[number]

export interface CompanyListParams {
  search: string
  /** A company has to match every one. */
  filters: CompanyFilter[]
  sort: CompanySort
  /** Starts at 1. */
  page: number
}

/** Keeps the search, filters, sort, and page in the URL, so going back or reloading restores them. */
export function useCompanyListParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parse(searchParams)

  const update = useCallback(
    (changes: Partial<CompanyListParams>, options?: { replace?: boolean }) => {
      setSearchParams((current) => {
        // Any other change shows other companies, so it goes back to the first page.
        const next = { ...parse(current), page: 1, ...changes }
        const result = new URLSearchParams()
        if (next.search) result.set('search', next.search)
        next.filters.forEach((filter) => result.append('filter', filter))
        if (next.sort !== 'recent') result.set('sort', next.sort)
        if (next.page > 1) result.set('page', String(next.page))
        return result
      }, options)
    },
    [setSearchParams],
  )

  return { params, update }
}

function parse(searchParams: URLSearchParams): CompanyListParams {
  const page = Number(searchParams.get('page'))
  return {
    search: searchParams.get('search')?.trim() ?? '',
    filters: COMPANY_FILTERS.filter((filter) => searchParams.getAll('filter').includes(filter)),
    sort: COMPANY_SORTS.find((sort) => sort === searchParams.get('sort')) ?? 'recent',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}
