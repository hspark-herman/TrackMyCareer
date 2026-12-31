import type { SalaryCurrency } from '@/features/jobs/salary'
import type { ApplicationStatus } from '@/features/jobs/types'

export interface Company {
  id: number
  companyName: string
  industry: string | null
  about: string | null
}

/** A company with figures about its jobs. */
export interface CompanySummary extends Company {
  createdAt: string
  /** Includes archived jobs. */
  jobCount: number
  /** Without archived jobs. A status without any job is left out. */
  statusCounts: Partial<Record<ApplicationStatus, number>>
  /** The range of its jobs' salaries. */
  salaryCurrency: SalaryCurrency | null
  salaryMin: number | null
  salaryMax: number | null
  /** Of a saved job, and not passed. */
  nearestDeadline: string | null
  /** The latest change to the company, its jobs, interviews, or notes. */
  lastActivityAt: string
  /** How many jobs got a first response. */
  responseCount: number
  /** The days until these responses, added up. */
  responseDays: number
}
