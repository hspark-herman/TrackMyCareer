import type { UpcomingInterview } from '@/features/dashboard/types'
import type { Reminders } from '@/features/interviews/types'
import { formatDeadlineTime, formatRelativeDay, formatTime, formatTimeLeft, parseDateTime } from '@/lib/date'

const MINUTE_IN_MS = 60 * 1000
const DAY_IN_MINUTES = 24 * 60

/** The latest one comes first. */
const TIMES: { name: keyof Reminders; minutes: number }[] = [
  { name: 'before10m', minutes: 10 },
  { name: 'before1h', minutes: 60 },
  { name: 'before24h', minutes: DAY_IN_MINUTES },
]

export interface Reminder {
  /** Tells whether it was shown already. An interview or a deadline that is moved gets new ones. */
  key: string
  title: string
  body: string
  /** The page that it opens. */
  path: string
}

/** The reminder that is due for an interview. Of several that were missed, only the latest one still says something. */
export function interviewReminder(
  interview: Pick<UpcomingInterview, 'id' | 'interviewAt' | 'title' | 'jobId' | 'companyName' | 'reminders'>,
  now: Date,
): Reminder | undefined {
  const { id, interviewAt, title, jobId, companyName, reminders } = interview
  const start = parseDateTime(interviewAt).getTime()
  if (start <= now.getTime()) return
  const due = TIMES.find(({ name, minutes }) => reminders[name] && start - minutes * MINUTE_IN_MS <= now.getTime())
  if (!due) return
  // The check runs some seconds after the full minute, which would make 59 minutes of an hour.
  const minute = new Date(Math.floor(now.getTime() / MINUTE_IN_MS) * MINUTE_IN_MS)
  return {
    key: `interview ${id} ${interviewAt.slice(0, 16)} ${due.name}`,
    title: `면접: ${companyName} · ${title}`,
    body: `${formatRelativeDay(interviewAt, now)} ${formatTime(interviewAt)} · ${formatTimeLeft(interviewAt, minute, '뒤')}`,
    path: `/jobs/${jobId}?tab=interviews`,
  }
}

/** The reminder of a job from one day before its deadline. The caller leaves out jobs that are not only saved. */
export function deadlineReminder(
  job: { id: number; jobTitle: string; companyName: string; deadline: string | null },
  now: Date,
): Reminder | undefined {
  const { id, jobTitle, companyName, deadline } = job
  if (!deadline) return
  const at = parseDateTime(deadline).getTime()
  // The minute of the deadline still counts.
  if (now.getTime() < at - DAY_IN_MINUTES * MINUTE_IN_MS || now.getTime() >= at + MINUTE_IN_MS) return
  return {
    key: `deadline ${id} ${deadline.slice(0, 16)}`,
    title: `공고 마감: ${companyName} · ${jobTitle}`,
    body: `${formatRelativeDay(deadline, now)}${formatDeadlineTime(deadline)}까지 지원할 수 있습니다.`,
    path: `/jobs/${id}`,
  }
}
