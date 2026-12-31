import { formatTime } from '@/lib/date'

import { withCommas, type SalaryCurrency } from './salary'
import type { ApplicationStatus, Job, JobRequest, WorkType } from './types'

/** What the form's controls hold. An empty string means the field is not filled in. */
export interface JobFormValues {
  jobTitle: string
  team: string
  companyId: string
  jobUrl: string
  appliedStatus: ApplicationStatus
  /** Only the day. */
  deadline: string
  deadlineTime: string
  appliedDate: string
  resumeVersion: string
  source: string
  location: string
  workType: WorkType | ''
  salaryCurrency: SalaryCurrency
  /** Digits with commas. */
  salaryMin: string
  salaryMax: string
  jobDescription: string
  coverLetter: string
}

const END_OF_DAY = '23:59'

export const EMPTY_JOB: JobFormValues = {
  jobTitle: '',
  team: '',
  companyId: '',
  jobUrl: '',
  appliedStatus: 'SAVED',
  deadline: '',
  deadlineTime: END_OF_DAY,
  appliedDate: '',
  resumeVersion: '',
  source: '',
  location: '',
  workType: '',
  salaryCurrency: 'KRW',
  salaryMin: '',
  salaryMax: '',
  jobDescription: '',
  coverLetter: '',
}

export function toFormValues(job: Job): JobFormValues {
  return {
    jobTitle: job.jobTitle,
    team: job.team ?? '',
    companyId: String(job.company.id),
    jobUrl: job.jobUrl ?? '',
    appliedStatus: job.appliedStatus,
    deadline: job.deadline?.slice(0, 10) ?? '',
    deadlineTime: job.deadline ? formatTime(job.deadline) : END_OF_DAY,
    appliedDate: job.appliedDate ?? '',
    resumeVersion: job.resumeVersion ?? '',
    source: job.source ?? '',
    location: job.location ?? '',
    workType: job.workType ?? '',
    salaryCurrency: job.salaryCurrency ?? 'KRW',
    salaryMin: job.salaryMin ? withCommas(job.salaryMin) : '',
    salaryMax: job.salaryMax ? withCommas(job.salaryMax) : '',
    jobDescription: job.jobDescription ?? '',
    coverLetter: job.coverLetter ?? '',
  }
}

export function toJobRequest(values: JobFormValues): JobRequest {
  const salaryMin = toAmount(values.salaryMin)
  const salaryMax = toAmount(values.salaryMax)
  return {
    companyId: values.companyId ? Number(values.companyId) : null,
    jobTitle: values.jobTitle,
    team: values.team.trim() || null,
    jobDescription: values.jobDescription.trim() || null,
    jobUrl: values.jobUrl.trim() || null,
    appliedStatus: values.appliedStatus,
    appliedDate: values.appliedDate || null,
    deadline: values.deadline ? `${values.deadline}T${values.deadlineTime || END_OF_DAY}` : null,
    coverLetter: values.coverLetter.trim() || null,
    resumeVersion: values.resumeVersion.trim() || null,
    source: values.source.trim() || null,
    location: values.location.trim() || null,
    workType: values.workType || null,
    salaryCurrency: salaryMin || salaryMax ? values.salaryCurrency : null,
    salaryMin,
    salaryMax,
  }
}

/** Keeps only the digits of what was typed, and separates them with commas. */
export function formatAmount(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 15)
  return digits && withCommas(Number(digits))
}

function toAmount(text: string): number | null {
  return text ? Number(text.replace(/,/g, '')) : null
}
