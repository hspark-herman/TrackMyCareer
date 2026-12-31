import { formatTime } from '@/lib/date'

import { LOCAL_ZONE } from './timeZones'
import {
  NO_REMINDERS,
  type Interview,
  type InterviewFormat,
  type InterviewRequest,
  type InterviewResult,
  type InterviewType,
  type Reminders,
} from './types'

/** What the form's controls hold. An empty string means the field is not filled in. */
export interface InterviewFormValues {
  jobId: string
  type: InterviewType | ''
  title: string
  /** 2/4, for the second of four stages. */
  stage: string
  /** The date and the time in `timeZone`. */
  date: string
  time: string
  timeZone: string
  durationMinutes: string
  format: InterviewFormat | ''
  place: string
  /** The role is empty when it is not known. */
  interviewers: { name: string; role: string }[]
  prepNote: string
  reminders: Reminders
  /** Empty while waiting for the result. */
  result: InterviewResult | ''
  resultDate: string
  review: string
  rejectJob: boolean
}

export const EMPTY_INTERVIEW: InterviewFormValues = {
  jobId: '',
  type: '',
  title: '',
  stage: '',
  date: '',
  time: '',
  timeZone: LOCAL_ZONE,
  durationMinutes: '60',
  format: 'VIDEO',
  place: '',
  interviewers: [],
  prepNote: '',
  reminders: NO_REMINDERS,
  result: '',
  resultDate: '',
  review: '',
  rejectJob: false,
}

export function toFormValues(interview: Interview): InterviewFormValues {
  return {
    jobId: String(interview.jobId),
    type: interview.type ?? '',
    title: interview.title,
    stage: interview.stage ? `${interview.stage}/${interview.stageTotal}` : '',
    date: interview.enteredAt.slice(0, 10),
    time: formatTime(interview.enteredAt),
    timeZone: interview.timeZone,
    durationMinutes: String(interview.durationMinutes),
    format: interview.format ?? '',
    place: interview.place ?? '',
    interviewers: interview.interviewers.map(({ name, role }) => ({ name, role: role ?? '' })),
    prepNote: interview.prepNote ?? '',
    reminders: interview.reminders,
    result: interview.result ?? '',
    resultDate: interview.resultDate ?? '',
    review: interview.review ?? '',
    rejectJob: false,
  }
}

/** Null until there is both a date and a time. */
export function toEnteredAt({ date, time }: InterviewFormValues): string | null {
  return date && time ? `${date}T${time}` : null
}

export function toInterviewRequest(values: InterviewFormValues): InterviewRequest {
  const [stage, stageTotal] = values.stage ? values.stage.split('/').map(Number) : [null, null]
  return {
    jobId: values.jobId ? Number(values.jobId) : null,
    type: values.type || null,
    title: values.title,
    stage,
    stageTotal,
    enteredAt: toEnteredAt(values),
    timeZone: values.timeZone,
    durationMinutes: Number(values.durationMinutes),
    format: values.format || null,
    place: values.place.trim() || null,
    interviewers: values.interviewers.map(({ name, role }) => ({ name, role: role || null })),
    prepNote: values.prepNote.trim() || null,
    reminders: values.reminders,
    result: values.result || null,
    resultDate: (values.result && values.resultDate) || null,
    review: values.review.trim() || null,
    rejectJob: values.result === 'FAILED' && values.rejectJob,
  }
}

/** The server has one value for the date and the time, and an error for each interviewer. */
export function toFieldErrors(
  { enteredAt, ...errors }: Record<string, string>,
  { date, time }: InterviewFormValues,
): Partial<Record<keyof InterviewFormValues, string>> {
  const interviewerError = Object.keys(errors).find((name) => name.startsWith('interviewers'))
  return {
    ...errors,
    date: enteredAt && (!date || time) ? enteredAt : undefined,
    time: enteredAt && date && !time ? enteredAt : undefined,
    stage: errors.stage ?? errors.stageTotal,
    interviewers: interviewerError && errors[interviewerError],
  }
}
