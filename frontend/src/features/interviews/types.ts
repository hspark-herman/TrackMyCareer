import type { ApplicationStatus } from '@/features/jobs/types'

export type InterviewType =
  | 'RECRUITER_CALL'
  | 'TECHNICAL'
  | 'SYSTEM_DESIGN'
  | 'PORTFOLIO'
  | 'HIRING_MANAGER'
  | 'ON_SITE_FINAL'

export type InterviewFormat = 'VIDEO' | 'PHONE' | 'ON_SITE'

export type InterviewResult = 'PASSED' | 'FAILED'

export interface Interviewer {
  name: string
  role: string | null
}

/** How long before an interview the browser reminds of it. */
export interface Reminders {
  before24h: boolean
  before1h: boolean
  before10m: boolean
}

export const NO_REMINDERS: Reminders = { before24h: false, before1h: false, before10m: false }

export interface Interview {
  id: number
  jobId: number
  jobTitle: string
  companyName: string
  /** The area of work. */
  team: string | null
  /** Local time without a time zone. */
  interviewAt: string
  /** The same moment in `timeZone`. */
  enteredAt: string
  timeZone: string
  durationMinutes: number
  title: string
  /** Null only for interviews from before there was a fixed list, like the format. */
  type: InterviewType | null
  stage: number | null
  stageTotal: number | null
  format: InterviewFormat | null
  place: string | null
  prepNote: string | null
  review: string | null
  /** Null while waiting for it. */
  result: InterviewResult | null
  resultDate: string | null
  interviewers: Interviewer[]
  reminders: Reminders
}

/** The body for creating or updating an interview. The server turns `enteredAt` into local time. */
export interface InterviewRequest
  extends Omit<
    Interview,
    'id' | 'jobId' | 'jobTitle' | 'companyName' | 'team' | 'interviewAt' | 'enteredAt' | 'durationMinutes'
  > {
  jobId: number | null
  enteredAt: string | null
  durationMinutes: number
  /** Also marks the job as rejected, together with a failed interview. */
  rejectJob: boolean
}

export interface InterviewOverlaps {
  /** The requested time as local time. */
  interviewAt: string
  overlaps: { id: number; companyName: string; title: string; interviewAt: string; durationMinutes: number }[]
}

/** A job to choose for an interview. */
export interface JobOption {
  id: number
  jobTitle: string
  companyName: string
  appliedStatus: ApplicationStatus
}

export interface ListedInterview extends Interview {
  /** Until its date and time have passed. */
  isUpcoming: boolean
}
