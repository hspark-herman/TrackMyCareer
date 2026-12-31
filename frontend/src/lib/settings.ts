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
}

/** What the server has until something is changed. Also used while it cannot be reached. */
export const DEFAULT_SETTINGS: Settings = {
  startPage: 'DASHBOARD',
  weekStart: 'SUNDAY',
  timeZone: 'Asia/Seoul',
  resumeVersion: null,
  salaryCurrency: 'KRW',
  interviewMinutes: 60,
}
