import { EMPTY_JOB, type JobFormValues } from './jobFormValues'

/** What was typed into the job form when it could not be saved. */
export interface UnsavedJob {
  /** An API timestamp. */
  keptAt: string
  values: JobFormValues
}

/** The form for a new job has one place, and every job has its own. */
const keyOf = (jobId?: number) => `unsavedJob.${jobId ?? 'new'}`

export function readUnsavedJob(jobId?: number): UnsavedJob | null {
  try {
    const { keptAt, values } = JSON.parse(localStorage.getItem(keyOf(jobId)) ?? 'null') as UnsavedJob
    if (Number.isNaN(Date.parse(keptAt))) return null
    // An older version of the app may have kept other fields.
    const names = Object.keys(EMPTY_JOB) as (keyof JobFormValues)[]
    const known = names.filter((name) => typeof values[name] === 'string').map((name) => [name, values[name]])
    return known.length > 0 ? { keptAt, values: { ...EMPTY_JOB, ...Object.fromEntries(known) } } : null
  } catch {
    // Nothing is kept, or it cannot be read.
    return null
  }
}

/** Returns when the values were kept, or null when the browser cannot keep them. */
export function keepUnsavedJob(values: JobFormValues, jobId?: number): string | null {
  const keptAt = new Date().toISOString()
  try {
    localStorage.setItem(keyOf(jobId), JSON.stringify({ keptAt, values }))
    return keptAt
  } catch {
    return null
  }
}

export function forgetUnsavedJob(jobId?: number) {
  try {
    localStorage.removeItem(keyOf(jobId))
  } catch {
    // The browser does not allow any storage, so there is nothing to remove.
  }
}
