import { fillIn } from './formValues'

/** What was typed into a form when it could not be saved. */
export interface UnsavedInput<V> {
  /** An API timestamp. */
  keptAt: string
  values: V
}

/** Where a form keeps its input. The form for a new record has one place, and every record and draft has its own. */
export const unsavedKey = (form: 'Job' | 'Interview', id?: number) => `unsaved${form}.${id ?? 'new'}`
export const unsavedDraftKey = (key: string, draftId: number) => `${key}.draft${draftId}`

/** Values that are missing or have another type are taken from the empty form. */
export function readUnsaved<V extends object>(key: string, emptyValues: V): UnsavedInput<V> | null {
  try {
    const { keptAt, values } = JSON.parse(localStorage.getItem(key) ?? 'null') as UnsavedInput<V>
    if (Number.isNaN(Date.parse(keptAt))) return null
    // An older version of the app may have kept other fields.
    return { keptAt, values: fillIn(emptyValues, values) }
  } catch {
    // Nothing is kept, or it cannot be read.
    return null
  }
}

/** Returns when the values were kept, or null when the browser cannot keep them. */
export function keepUnsaved(key: string, values: object): string | null {
  const keptAt = new Date().toISOString()
  try {
    localStorage.setItem(key, JSON.stringify({ keptAt, values }))
    return keptAt
  } catch {
    return null
  }
}

/** For when all data is deleted, which the kept input belongs to. */
export function forgetAllUnsaved() {
  Object.keys(localStorage)
    .filter((key) => /^unsaved(Job|Interview)\./.test(key))
    .forEach(forgetUnsaved)
}

export function forgetUnsaved(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // The browser does not allow any storage, so there is nothing to remove.
  }
}
