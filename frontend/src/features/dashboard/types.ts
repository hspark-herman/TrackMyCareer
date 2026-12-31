import type { JobSummary } from '@/features/jobs/types'

export interface UpcomingInterview {
  id: number
  /** Local time without a time zone. */
  interviewAt: string
  type: string | null
  jobId: number
  jobTitle: string
  companyName: string
  /** The first part of the job description, on one line. */
  jobDescriptionStart: string | null
}

export interface Dashboard {
  totalJobs: number
  totalApplied: number
  interviews: number
  offers: number
  rejected: number
  deadlinesComingSoon: number
  upcomingDeadlines: JobSummary[]
  upcomingInterviews: UpcomingInterview[]
}
