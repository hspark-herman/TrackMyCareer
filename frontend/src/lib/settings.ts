import type { Reminders } from '@/features/interviews/types'
import type { SalaryCurrency } from '@/features/jobs/salary'

export type StartPage = 'DASHBOARD' | 'JOBS' | 'INTERVIEWS'

export type WeekStart = 'SUNDAY' | 'MONDAY'

export interface Settings {
  startPage: StartPage
  weekStart: WeekStart
  /** Only what a new interview starts with. Every time is shown in Seoul time. */
  timeZone: string
  resumeVersion: string | null
  salaryCurrency: SalaryCurrency
  interviewMinutes: number
  /** What a new interview starts with. */
  reminders: Reminders
  /** Whether to remind of saved jobs one day before their deadline. */
  remindDeadline: boolean
}

/** What the server has until something is changed. Also used while it cannot be reached. */
export const DEFAULT_SETTINGS: Settings = {
  startPage: 'DASHBOARD',
  weekStart: 'SUNDAY',
  timeZone: 'Asia/Seoul',
  resumeVersion: null,
  salaryCurrency: 'KRW',
  interviewMinutes: 60,
  reminders: { before24h: true, before1h: true, before10m: false },
  remindDeadline: true,
}
