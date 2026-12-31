import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { Pagination } from '@/components/Pagination'
import { SortSelect } from '@/components/SortSelect'
import { StatePanel } from '@/components/StatePanel'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateWithWeekday, formatDaysAgo, toApiDate } from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'

import type { Note } from './types'
import { NOTE_SORTS, useNoteListParams, type NoteSort } from './useNoteListParams'

const PAGE_SIZE = 10

const SORT_LABELS: Record<NoteSort, string> = { newest: '최신순', oldest: '오래된순', company: '회사명순' }

/** The notes of every job. They are written, edited, and deleted on the page of their job. */
export function NotesPage() {
  const { params, update } = useNoteListParams()
  const { data: notes, error, retry } = useApiGet<Note[]>('/api/notes')

  if (error) return <LoadError error={error} onRetry={retry} />

  const totalPages = Math.ceil((notes?.length ?? 0) / PAGE_SIZE)
  // The page in the URL can be past the end, for example after a note was deleted.
  const page = Math.min(params.page, Math.max(totalPages, 1)) - 1

  return (
    <div className="flex flex-col gap-4">
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">메모</h1>
        {notes && notes.length > 0 && (
          <SortSelect
            value={params.sort}
            onChange={(sort) => update({ sort, page: 1 })}
            options={NOTE_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
          />
        )}
      </header>

      {!notes && <NotesLoading />}
      {notes?.length === 0 && (
        <StatePanel
          level={2}
          icon="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"
          title="아직 메모가 없습니다"
          description="공고 상세의 메모 탭에서 남긴 메모가 여기에 모입니다."
        />
      )}
      {notes && notes.length > 0 && (
        <section aria-label="메모 목록" className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
          <ul>
            {sortNotes(notes, params.sort)
              .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
              .map((note) => (
                <NoteRow key={note.id} note={note} />
              ))}
          </ul>
          <div className="border-t px-6 py-3">
            <Pagination
              page={{ page, size: PAGE_SIZE, totalElements: notes.length, totalPages }}
              onPageChange={(page) => update({ ...params, page })}
            />
          </div>
        </section>
      )}
    </div>
  )
}

function NoteRow({ note: { jobId, jobTitle, companyName, note, createdAt } }: { note: Note }) {
  const day = toApiDate(new Date(createdAt))

  return (
    <li className="flex items-center gap-4 border-t px-6 py-3.5 first:border-t-0 hover:bg-[#fafafa]">
      <JobAvatar id={jobId} title={jobTitle} />
      <div className="flex min-w-0 flex-1 flex-col gap-1 leading-5">
        <Link to={`/jobs/${jobId}?tab=notes`} className="truncate font-medium hover:underline">
          {note}
        </Link>
        <span className="text-[13px] wrap-anywhere text-muted-foreground">
          {jobTitle} · {companyName}
        </span>
      </div>
      <div className="flex shrink-0 flex-col gap-1 text-right leading-5 tabular-nums">
        <span className="font-medium">{formatDaysAgo(day)}</span>
        <span className="text-[13px] text-muted-foreground">{formatDateWithWeekday(day)}</span>
      </div>
    </li>
  )
}

/** The API returns the newest note first, and the notes of one company keep that order. */
function sortNotes(notes: Note[], sort: NoteSort): Note[] {
  switch (sort) {
    case 'newest':
      return notes
    case 'oldest':
      return [...notes].reverse()
    case 'company':
      return [...notes].sort((a, b) => a.companyName.localeCompare(b.companyName, 'ko'))
  }
}

function NotesLoading() {
  return (
    <Loading className="rounded-xl border bg-card shadow-xs">
      {[1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="flex items-center gap-4 border-t px-6 py-3.5 first:border-t-0">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <Skeleton className="w-3/5" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="w-14" />
        </div>
      ))}
    </Loading>
  )
}
