import type { FormValues } from './formValues'

export type DraftKind = 'JOB' | 'INTERVIEW'

/** A job or an interview that was started but not saved. */
export interface Draft {
  id: number
  kind: DraftKind
  /** What the form held, perhaps in an older version of the app. Read it with `fillIn`. */
  content: FormValues
  /** An API timestamp. */
  savedAt: string
}

export const draftsPath = (kind: DraftKind) => `/api/drafts?kind=${kind}`
