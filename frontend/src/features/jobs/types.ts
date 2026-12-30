export const APPLICATION_STATUSES = ['SAVED', 'APPLIED', 'INTERVIEWING', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export type WorkType = 'REMOTE' | 'HYBRID' | 'ON_SITE'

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
}

export interface JobStatusCounts {
  total: number
  counts: Record<ApplicationStatus, number>
}
