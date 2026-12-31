import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatTime, parseDate, toApiDate } from '@/lib/date'
import { useSettings } from '@/lib/useSettings'
import { cn } from '@/lib/utils'

import type { ListedInterview } from './types'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

interface InterviewCalendarProps {
  interviews: ListedInterview[]
  /** yyyy-MM */
  month: string
  now: Date
  onMonthChange: (month: string) => void
}

export function InterviewCalendar({ interviews, month, now, onMonthChange }: InterviewCalendarProps) {
  const first = parseDate(`${month}-01`)
  const today = toApiDate(now)
  const firstWeekday = useSettings().settings.weekStart === 'MONDAY' ? 1 : 0
  const move = (months: number) =>
    onMonthChange(toApiDate(new Date(first.getFullYear(), first.getMonth() + months, 1)).slice(0, 7))

  return (
    <section aria-label="면접 캘린더" className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <h2 aria-live="polite" className="text-base font-semibold">
          {first.getFullYear()}년 {first.getMonth() + 1}월
        </h2>
        <div className="flex items-center gap-2">
          <Legend color="bg-brand" label="예정" />
          <Legend color="bg-[#a3a3a3]" label="완료" />
          <Button variant="outline" size="icon-sm" aria-label="이전 달" className="ml-2" onClick={() => move(-1)}>
            <Icon path="M15 5l-7 7 7 7" />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="다음 달" onClick={() => move(1)}>
            <Icon path="M9 5l7 7-7 7" />
          </Button>
        </div>
      </div>
      <Table className="min-w-[760px] table-fixed border-collapse">
        <TableHeader>
          <TableRow>
            {[...WEEKDAYS.slice(firstWeekday), ...WEEKDAYS.slice(0, firstWeekday)].map((weekday) => (
              <TableHead key={weekday} className="border-t bg-[#fafafa] px-2.5 py-2 font-medium">
                {weekday}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {weeksOf(first, firstWeekday).map((week) => (
            <TableRow key={week[0].getTime()}>
              {week.map((date) => {
                const day = toApiDate(date)
                const isInMonth = date.getMonth() === first.getMonth()
                const isToday = day === today
                return (
                  <TableCell
                    key={day}
                    aria-current={isToday ? 'date' : undefined}
                    className={cn('h-26 border p-2 align-top', !isInMonth && 'bg-[#fafafa]')}
                  >
                    <span
                      className={cn(
                        'inline-flex h-6 min-w-6 items-center justify-center rounded-full text-[13px] tabular-nums',
                        isToday ? 'bg-primary text-primary-foreground' : !isInMonth && 'text-[#767676]',
                      )}
                    >
                      {date.getDate()}
                    </span>
                    {interviews
                      .filter(({ interviewAt }) => interviewAt.startsWith(day))
                      .sort((a, b) => a.interviewAt.localeCompare(b.interviewAt))
                      .map((interview) => (
                        <CalendarEntry key={interview.id} interview={interview} />
                      ))}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

function CalendarEntry({ interview }: { interview: ListedInterview }) {
  const { jobId, jobTitle, companyName, interviewAt, title, isUpcoming } = interview
  const text = `${formatTime(interviewAt)} ${companyName}`
  return (
    <Link
      to={`/jobs/${jobId}?tab=interviews`}
      title={`${text} ${jobTitle} ${title}`}
      className={cn(
        'mt-1 block truncate rounded-[6px] px-1.5 py-[3px] text-xs leading-[18px] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring',
        isUpcoming ? 'bg-[#dbeafe] text-[#193cb8]' : 'bg-[#f0f0f0] text-[#404040]',
      )}
    >
      {text}
    </Link>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
      <span aria-hidden="true" className={cn('size-2 rounded-[2px]', color)} />
      {label}
    </span>
  )
}

/** Whole weeks that begin on a weekday (0 is Sunday), with the days around the month that fill them. */
function weeksOf(first: Date, firstWeekday: number): Date[][] {
  const [year, month] = [first.getFullYear(), first.getMonth()]
  const offset = (first.getDay() - firstWeekday + 7) % 7
  const count = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7)
  return Array.from({ length: count }, (_, week) =>
    WEEKDAYS.map((_, weekday) => new Date(year, month, 1 - offset + week * 7 + weekday)),
  )
}
