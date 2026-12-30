import type { JobSummary } from '@/features/jobs/types'

export interface Dashboard {
  totalJobs: number
  totalApplied: number
  interviews: number
  offers: number
  rejected: number
  deadlinesComingSoon: number
  upcomingDeadlines: JobSummary[]
}
