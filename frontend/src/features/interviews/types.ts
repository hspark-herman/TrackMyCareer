export interface Interview {
  id: number
  jobId: number
  /** Local time without a time zone. */
  interviewAt: string
  type: string | null
  summary: string | null
}
