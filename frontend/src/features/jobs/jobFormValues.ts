import type { ApplicationStatus, Job, JobRequest, WorkType } from './types'

/** What the form's controls hold. An empty string means the field is not filled in. */
export interface JobFormValues {
  jobTitle: string
  companyId: string
  jobUrl: string
  appliedStatus: ApplicationStatus
  deadline: string
  appliedDate: string
  resumeVersion: string
  source: string
  location: string
  workType: WorkType | ''
  salaryRange: string
  jobDescription: string
  coverLetter: string
}

export const EMPTY_JOB: JobFormValues = {
  jobTitle: '',
  companyId: '',
  jobUrl: '',
  appliedStatus: 'SAVED',
  deadline: '',
  appliedDate: '',
  resumeVersion: '',
  source: '',
  location: '',
  workType: '',
  salaryRange: '',
  jobDescription: '',
  coverLetter: '',
}

export function toFormValues(job: Job): JobFormValues {
  return {
    jobTitle: job.jobTitle,
    companyId: String(job.company.id),
    jobUrl: job.jobUrl ?? '',
    appliedStatus: job.appliedStatus,
    deadline: job.deadline ?? '',
    appliedDate: job.appliedDate ?? '',
    resumeVersion: job.resumeVersion ?? '',
    source: job.source ?? '',
    location: job.location ?? '',
    workType: job.workType ?? '',
    salaryRange: job.salaryRange ?? '',
    jobDescription: job.jobDescription ?? '',
    coverLetter: job.coverLetter ?? '',
  }
}

export function toJobRequest(values: JobFormValues): JobRequest {
  return {
    companyId: values.companyId ? Number(values.companyId) : null,
    jobTitle: values.jobTitle,
    jobDescription: values.jobDescription.trim() || null,
    jobUrl: values.jobUrl.trim() || null,
    appliedStatus: values.appliedStatus,
    appliedDate: values.appliedDate || null,
    deadline: values.deadline || null,
    coverLetter: values.coverLetter.trim() || null,
    resumeVersion: values.resumeVersion.trim() || null,
    source: values.source.trim() || null,
    location: values.location.trim() || null,
    workType: values.workType || null,
    salaryRange: values.salaryRange.trim() || null,
  }
}
