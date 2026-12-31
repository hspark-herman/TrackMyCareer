import { useCallback, useRef, type RefObject } from 'react'
import { Link } from 'react-router'

import { CALENDAR_ICON, Icon, PLUS_ICON, SEARCH_ICON } from '@/components/Icon'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { SearchBox } from '@/components/SearchBox'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Toggle } from '@/components/ui/toggle'
import { parseDateTime } from '@/lib/date'
import { withAnd } from '@/lib/korean'
import { useApiGet } from '@/lib/useApiGet'
import { useNow } from '@/lib/useNow'

import { InterviewCalendar } from './InterviewCalendar'
import { InterviewList } from './InterviewList'
import { TYPE_LABELS } from './labels'
import { NextInterview } from './NextInterview'
import type { Interview, ListedInterview } from './types'
import {
  INTERVIEW_FILTERS,
  useInterviewListParams,
  type InterviewFilter,
  type InterviewListParams,
} from './useInterviewListParams'

const FILTER_LABELS: Record<InterviewFilter, string> = { upcoming: '예정', past: '지난 면접', all: '전체' }

const SEGMENTS = 'flex max-w-full gap-0.5 overflow-x-auto rounded-[9px] bg-muted p-[3px]'

/** Every interview is loaded at once, so filters, search, and the calendar need no request. */
export function InterviewsPage() {
  const { params, update } = useInterviewListParams()
  const { data, error, retry } = useApiGet<Interview[]>('/api/interviews')
  const now = useNow()
  const heading = useRef<HTMLHeadingElement>(null)
  const search = useCallback((text: string) => update({ search: text }, { replace: true }), [update])

  if (error) return <LoadError error={error} onRetry={retry} />

  const interviews = data?.map((interview) => ({ ...interview, isUpcoming: parseDateTime(interview.interviewAt) >= now }))
  const next = interviews?.find(({ isUpcoming }) => isUpcoming)

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-col gap-0.5">
          <h1 ref={heading} tabIndex={-1} className="text-2xl leading-9 font-semibold tracking-[-0.02em] outline-none">
            면접
          </h1>
          {interviews && interviews.length > 0 && (
            <p className="text-muted-foreground">
              예정 {filterInterviews(interviews, 'upcoming').length}건 · 지금까지 완료{' '}
              {filterInterviews(interviews, 'past').length}건
            </p>
          )}
        </div>
        <Button asChild>
          <Link to="/interviews/new">
            <Icon path={PLUS_ICON} />
            면접 일정 추가
          </Link>
        </Button>
      </header>

      {!interviews && <InterviewsLoading />}
      {interviews?.length === 0 && (
        <StatePanel
          level={2}
          icon={CALENDAR_ICON}
          title="아직 등록한 면접이 없습니다"
          description="면접이 잡히면 일정을 추가해 두고 미리 준비하세요."
        />
      )}
      {next && <NextInterview interview={next} now={now} />}
      {interviews && interviews.length > 0 && (
        <Interviews
          interviews={interviews}
          now={now}
          params={params}
          onSearch={search}
          onChange={update}
          onReset={(changes) => {
            update(changes)
            // The button that was pressed disappears.
            heading.current?.focus({ preventScroll: true })
          }}
          onDeleted={retry}
          fallbackFocus={heading}
        />
      )}
    </div>
  )
}

interface InterviewsProps {
  interviews: ListedInterview[]
  now: Date
  params: InterviewListParams
  onSearch: (search: string) => void
  onChange: (changes: Partial<InterviewListParams>, options?: { replace?: boolean }) => void
  /** Like onChange, from a button that disappears with it. */
  onReset: (changes: Partial<InterviewListParams>) => void
  onDeleted: () => void
  fallbackFocus: RefObject<HTMLElement | null>
}

function Interviews({ interviews, now, params, onSearch, onChange, onReset, onDeleted, fallbackFocus }: InterviewsProps) {
  const matching = interviews.filter((interview) => matches(interview, params.search))
  const shown = filterInterviews(matching, params.filter)

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="면접 필터" className={SEGMENTS}>
          {INTERVIEW_FILTERS.map((filter) => (
            <Toggle
              key={filter}
              variant="segment"
              className="gap-1.5 px-3"
              pressed={filter === params.filter}
              // Pressing the selected one again keeps it selected.
              onPressedChange={() => onChange({ filter })}
            >
              {/* The space is for screen readers. The gap is what is seen. */}
              {FILTER_LABELS[filter]}{' '}
              <span className="font-normal tabular-nums">{filterInterviews(matching, filter).length}</span>
            </Toggle>
          ))}
        </div>
        <div className="flex flex-[1_1_300px] flex-wrap justify-end gap-2">
          <SearchBox
            label="면접 검색"
            placeholder="회사, 공고, 면접관 검색"
            search={params.search}
            isLive
            onSearch={onSearch}
          />
          <div role="group" aria-label="보기 방식" className={SEGMENTS}>
            <Toggle
              variant="segment"
              className="gap-1.5 px-3"
              pressed={params.view === 'list'}
              onPressedChange={() => onChange({ view: 'list' })}
            >
              <Icon path="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
              목록
            </Toggle>
            <Toggle
              variant="segment"
              className="gap-1.5 px-3"
              pressed={params.view === 'calendar'}
              onPressedChange={() => onChange({ view: 'calendar' })}
            >
              <Icon path={CALENDAR_ICON} />
              캘린더
            </Toggle>
          </div>
        </div>
      </div>

      {params.view === 'calendar' ? (
        <InterviewCalendar
          interviews={shown}
          month={params.month}
          now={now}
          onMonthChange={(month) => onChange({ month }, { replace: true })}
        />
      ) : shown.length > 0 ? (
        <InterviewList interviews={shown} now={now} onDeleted={onDeleted} fallbackFocus={fallbackFocus} />
      ) : (
        <NothingShown params={params} hasOthers={matching.length > 0} onReset={onReset} />
      )}
    </>
  )
}

interface NothingShownProps {
  params: InterviewListParams
  /** Another filter would show some. */
  hasOthers: boolean
  onReset: (changes: Partial<InterviewListParams>) => void
}

function NothingShown({ params: { search, filter }, hasOthers, onReset }: NothingShownProps) {
  if (search) {
    return (
      <StatePanel
        level={2}
        icon={SEARCH_ICON}
        title={`${withAnd(`'${search}'`)} 맞는 면접이 없습니다`}
        description="회사, 공고, 면접 제목과 유형, 담당 업무, 면접관에서 찾았습니다."
        actions={
          <>
            <Button onClick={() => onReset({ search: '' })}>검색어 지우기</Button>
            {hasOthers && (
              <Button variant="outline" onClick={() => onReset({ filter: 'all' })}>
                전체에서 보기
              </Button>
            )}
          </>
        }
      />
    )
  }
  const isPast = filter === 'past'
  return (
    <StatePanel
      level={2}
      icon={CALENDAR_ICON}
      title={isPast ? '지난 면접이 없습니다' : '예정된 면접이 없습니다'}
      description={
        isPast
          ? '면접이 끝나면 여기에서 결과와 후기를 남길 수 있습니다.'
          : '면접이 잡히면 일정을 추가해 두고 미리 준비하세요.'
      }
      actions={
        <Button variant="outline" onClick={() => onReset({ filter: isPast ? 'upcoming' : 'past' })}>
          {isPast ? '예정된 면접 보기' : '지난 면접 보기'}
        </Button>
      }
    />
  )
}

function InterviewsLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-xl border bg-card p-6 shadow-xs">
        <div className="flex w-[150px] flex-col gap-3">
          <Skeleton className="w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <Skeleton className="w-48" />
          <Skeleton className="h-5 w-64" />
        </div>
      </div>
      <div className="rounded-xl border bg-card shadow-xs">
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-4 border-t px-6 py-4 first:border-t-0">
            <Skeleton className="w-12" />
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Skeleton className="w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  )
}

/** Upcoming interviews start with the nearest, past ones with the latest. */
function filterInterviews(interviews: ListedInterview[], filter: InterviewFilter): ListedInterview[] {
  const upcoming = filter === 'past' ? [] : interviews.filter(({ isUpcoming }) => isUpcoming)
  const past = filter === 'upcoming' ? [] : interviews.filter(({ isUpcoming }) => !isUpcoming).reverse()
  return [...upcoming, ...past]
}

function matches({ companyName, jobTitle, team, title, type, interviewers }: Interview, search: string): boolean {
  const names = interviewers.map(({ name }) => name)
  return [companyName, jobTitle, team, title, type && TYPE_LABELS[type], ...names]
    .join('\n')
    .toLowerCase()
    .includes(search.toLowerCase())
}
