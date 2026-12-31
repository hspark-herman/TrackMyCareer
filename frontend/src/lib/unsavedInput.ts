/** What was typed into a form when it could not be saved. */
export interface UnsavedInput<V> {
  /** An API timestamp. */
  keptAt: string
  values: V
}

/** Where a form keeps its input. The form for a new record has one place, and every record has its own. */
export const unsavedKey = (form: 'Job' | 'Interview', id?: number) => `unsaved${form}.${id ?? 'new'}`

/** Values that are missing or have another type are taken from the empty form. */
export function readUnsaved<V extends object>(key: string, emptyValues: V): UnsavedInput<V> | null {
  try {
    const { keptAt, values } = JSON.parse(localStorage.getItem(key) ?? 'null') as UnsavedInput<V>
    if (Number.isNaN(Date.parse(keptAt))) return null
    // An older version of the app may have kept other fields.
    const names = Object.keys(emptyValues) as (keyof V)[]
    const known = names.filter((name) => isSameType(values[name], emptyValues[name])).map((name) => [name, values[name]])
    return known.length > 0 ? { keptAt, values: { ...emptyValues, ...Object.fromEntries(known) } } : null
  } catch {
    // Nothing is kept, or it cannot be read.
    return null
  }
}

function isSameType(value: unknown, example: unknown): boolean {
  return typeof value === typeof example && Array.isArray(value) === Array.isArray(example)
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

export function forgetUnsaved(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // The browser does not allow any storage, so there is nothing to remove.
  }
}
