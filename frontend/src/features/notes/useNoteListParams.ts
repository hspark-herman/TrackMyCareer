import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

export const NOTE_SORTS = ['newest', 'oldest', 'company'] as const

export type NoteSort = (typeof NOTE_SORTS)[number]

export interface NoteListParams {
  sort: NoteSort
  /** Starts at 1. */
  page: number
}

/** Keeps the sort and page in the URL, so going back or reloading restores them. */
export function useNoteListParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Number(searchParams.get('page'))
  const params: NoteListParams = {
    sort: NOTE_SORTS.find((sort) => sort === searchParams.get('sort')) ?? 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }

  const update = useCallback(
    ({ sort, page }: NoteListParams) => {
      const result = new URLSearchParams()
      if (sort !== 'newest') result.set('sort', sort)
      if (page > 1) result.set('page', String(page))
      setSearchParams(result)
    },
    [setSearchParams],
  )

  return { params, update }
}
