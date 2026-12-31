import type { Company } from '@/features/companies/types'

export const APPLICATION_STATUSES = ['SAVED', 'APPLIED', 'INTERVIEWING', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export type WorkType = 'REMOTE' | 'HYBRID' | 'ON_SITE'

export interface Job {
  id: number
  company: Company
  jobTitle: string
  jobDescription: string | null
  jobUrl: string | null
  appliedStatus: ApplicationStatus
  appliedDate: string | null
  deadline: string | null
  coverLetter: string | null
  resumeVersion: string | null
  source: string | null
  location: string | null
  workType: WorkType | null
  salaryRange: string | null
  expired: boolean
  archivedAt: string | null
  createdAt: string
}

/** The body for changing only the status. Both values are saved as given. */
export type JobStatus = Pick<Job, 'appliedStatus' | 'appliedDate'>

export interface JobSummary {
  id: number
  jobTitle: string
  companyId: number
  companyName: string
  appliedStatus: ApplicationStatus
  appliedDate: string | null
  deadline: string | null
  expired: boolean
  location: string | null
  workType: WorkType | null
  source: string | null
  salaryRange: string | null
  archivedAt: string | null
}

/** The body for creating or updating a job. Empty fields are null. */
export interface JobRequest {
  companyId: number | null
  jobTitle: string
  jobDescription: string | null
  jobUrl: string | null
  appliedStatus: ApplicationStatus
  appliedDate: string | null
  deadline: string | null
  coverLetter: string | null
  resumeVersion: string | null
  source: string | null
  location: string | null
  workType: WorkType | null
  salaryRange: string | null
}

export interface DuplicateJob {
  id: number
  jobTitle: string
  companyName: string
  appliedStatus: ApplicationStatus
}

export interface JobStatusCounts {
  total: number
  counts: Record<ApplicationStatus, number>
  /** Not part of the total or the other counts. */
  archived: number
}
