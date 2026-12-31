import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

import { toApiDate } from '@/lib/date'

export const INTERVIEW_FILTERS = ['upcoming', 'past', 'all'] as const

export type InterviewFilter = (typeof INTERVIEW_FILTERS)[number]

export interface InterviewListParams {
  filter: InterviewFilter
  view: 'list' | 'calendar'
  search: string
  /** The month of the calendar, as yyyy-MM. */
  month: string
}

/** Keeps the filter, search, view, and month in the URL, so going back or reloading restores them. */
export function useInterviewListParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parse(searchParams)

  const update = useCallback(
    (changes: Partial<InterviewListParams>, options?: { replace?: boolean }) => {
      setSearchParams((current) => {
        const next = { ...parse(current), ...changes }
        const result = new URLSearchParams()
        if (next.search) result.set('search', next.search)
        if (next.filter !== 'upcoming') result.set('filter', next.filter)
        if (next.view === 'calendar') result.set('view', 'calendar')
        if (next.view === 'calendar' && next.month !== currentMonth()) result.set('month', next.month)
        return result
      }, options)
    },
    [setSearchParams],
  )

  return { params, update }
}

function parse(searchParams: URLSearchParams): InterviewListParams {
  const month = searchParams.get('month') ?? ''
  return {
    filter: INTERVIEW_FILTERS.find((filter) => filter === searchParams.get('filter')) ?? 'upcoming',
    view: searchParams.get('view') === 'calendar' ? 'calendar' : 'list',
    search: searchParams.get('search')?.trim() ?? '',
    month: /^[12]\d{3}-(0[1-9]|1[0-2])$/.test(month) ? month : currentMonth(),
  }
}

const currentMonth = () => toApiDate(new Date()).slice(0, 7)
