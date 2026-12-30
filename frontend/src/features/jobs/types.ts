export type ApplicationStatus = 'SAVED' | 'APPLIED' | 'INTERVIEWING' | 'OFFER' | 'REJECTED' | 'WITHDRAWN'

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
