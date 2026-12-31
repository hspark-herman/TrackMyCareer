import type { RefObject } from 'react'
import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { RecordMenu } from '@/components/RecordMenu'
import { daysUntil, formatDate, formatDateWithWeekday, formatDayDistance, formatTime, parseDate } from '@/lib/date'
import { forgetUnsaved, unsavedKey } from '@/lib/unsavedInput'
import { cn } from '@/lib/utils'

import { DeleteDescription } from './DeleteDescription'
import { RESULT_LABELS, WAITING_LABEL } from './labels'
import { describePlace } from './meetingLink'
import type { ListedInterview } from './types'

/** Days from here on could be of another year than expected. */
const FAR_AWAY_DAYS = 180

const PILL = 'max-w-full rounded-[11px] px-[9px] text-xs leading-[22px] font-medium'

interface InterviewListProps {
  /** The days appear in the order of their first interview. */
  interviews: ListedInterview[]
  now: Date
  onDeleted: () => void
  /** Gets the focus after an interview was deleted. */
  fallbackFocus: RefObject<HTMLElement | null>
}

export function InterviewList({ interviews, now, onDeleted, fallbackFocus }: InterviewListProps) {
  return groupByDay(interviews).map(({ day, items }) => {
    const label = describeDay(day, now)
    return (
      <section key={day} aria-label={label} className="min-w-0 rounded-xl border bg-card shadow-xs">
        <div className="flex items-center justify-between gap-3 px-6 py-3">
          <h2 className={cn('font-semibold', !items.some(({ isUpcoming }) => isUpcoming) && 'text-[#5c5c5c]')}>{label}</h2>
          <span className="shrink-0 text-[13px] text-muted-foreground">면접 {items.length}개</span>
        </div>
        <ul>
          {items.map((interview) => (
            <InterviewRow
              key={interview.id}
              interview={interview}
              now={now}
              onDeleted={onDeleted}
              fallbackFocus={fallbackFocus}
            />
          ))}
        </ul>
      </section>
    )
  })
}

function InterviewRow({
  interview,
  now,
  onDeleted,
  fallbackFocus,
}: Omit<InterviewListProps, 'interviews'> & { interview: ListedInterview }) {
  const { id, jobId, jobTitle, companyName, team, interviewAt, durationMinutes, title, interviewers } = interview
  const place = describePlace(interview)
  const [first, ...others] = interviewers

  return (
    <li className="flex items-center gap-4 border-t px-6 py-3.5 leading-5 last:rounded-b-xl hover:bg-[#fafafa]">
      <div className="flex w-16 shrink-0 flex-col tabular-nums">
        <span className="font-semibold">{formatTime(interviewAt)}</span>
        <span className="text-[13px] text-muted-foreground">{durationMinutes}분</span>
      </div>
      <JobAvatar id={jobId} title={jobTitle} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link to={`/jobs/${jobId}?tab=interviews`} className="leading-[22px] font-medium wrap-anywhere hover:underline">
            {title}
          </Link>
          <StatusPill interview={interview} now={now} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          <span className="wrap-anywhere">
            {companyName} - {jobTitle}
          </span>
          {team && <span className={cn(PILL, 'bg-muted wrap-anywhere text-[#404040]')}>{team}</span>}
          {place && <span className="wrap-anywhere">{place}</span>}
        </div>
      </div>
      {first && (
        <div className="hidden shrink-0 items-center gap-2 min-[760px]:flex">
          <PersonAvatar name={first.name} className="size-8 text-[13px]" />
          <span className="flex w-[92px] flex-col text-[13px] leading-[18px] wrap-anywhere">
            <span>
              {first.name}
              {others.length > 0 && ` 외 ${others.length}명`}
            </span>
            <span className="text-muted-foreground">{first.role}</span>
          </span>
        </div>
      )}
      <RecordMenu
        label={`${formatDate(interviewAt)} ${companyName} 면접 메뉴`}
        edit={`/interviews/${id}/edit`}
        deletion={{
          title: '이 면접을 삭제할까요?',
          description: <DeleteDescription interviewAt={interviewAt} title={title} />,
          path: `/api/interviews/${id}`,
          onDeleted: () => {
            forgetUnsaved(unsavedKey('Interview', id))
            onDeleted()
          },
        }}
        fallbackFocus={fallbackFocus}
      />
    </li>
  )
}

/** The days left, or the result once the interview is over. */
function StatusPill({ interview: { interviewAt, isUpcoming, result }, now }: { interview: ListedInterview; now: Date }) {
  if (isUpcoming) {
    const isSoon = daysUntil(interviewAt, now) <= 1
    return (
      <span className={cn(PILL, isSoon ? 'bg-[#dbeafe] text-[#193cb8]' : 'bg-muted text-[#5c5c5c]')}>
        {formatDayDistance(interviewAt, now)}
      </span>
    )
  }
  const color =
    result === 'PASSED'
      ? 'bg-[#d0fae5] text-[#006045]'
      : result === 'FAILED'
        ? 'bg-[#ffe2e2] text-[#9f0712]'
        : 'bg-[#fef3c6] text-[#7b3306]'
  return <span className={cn(PILL, color)}>{result ? RESULT_LABELS[result] : WAITING_LABEL}</span>
}

export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-[#e5e5e5] font-medium text-[#404040]',
        className,
      )}
    >
      {Array.from(name)[0]}
    </span>
  )
}

function groupByDay(interviews: ListedInterview[]) {
  const days = new Map<string, ListedInterview[]>()
  for (const interview of interviews) {
    const day = interview.interviewAt.slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), interview])
  }
  return [...days].map(([day, items]) => ({
    day,
    items: items.sort((a, b) => a.interviewAt.localeCompare(b.interviewAt)),
  }))
}

/** 내일 · 12월 31일 (목) */
function describeDay(day: string, now: Date): string {
  const days = daysUntil(day, now)
  const date = formatDateWithWeekday(day)
  if (Math.abs(days) >= FAR_AWAY_DAYS) return `${parseDate(day).getFullYear()}년 ${date}`
  return days >= 0 && days <= 2 ? `${formatDayDistance(day, now)} · ${date}` : date
}
