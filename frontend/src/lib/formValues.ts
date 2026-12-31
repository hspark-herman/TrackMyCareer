/** The values of a form that were kept somewhere, and so may not fit the form anymore. */
export type FormValues = object

/** Takes the values that are missing or have another type from the empty form. */
export function fillIn<V extends object>(emptyValues: V, kept: FormValues): V {
  const names = Object.keys(emptyValues) as (keyof V)[]
  const values = kept as Partial<V>
  const known = names.filter((name) => isSameType(values[name], emptyValues[name])).map((name) => [name, values[name]])
  return { ...emptyValues, ...Object.fromEntries(known) }
}

export function isDifferent<V extends object>(values: V, others: V): boolean {
  return (Object.keys(values) as (keyof V)[]).some((name) => JSON.stringify(values[name]) !== JSON.stringify(others[name]))
}

function isSameType(value: unknown, example: unknown): boolean {
  return typeof value === typeof example && Array.isArray(value) === Array.isArray(example)
}
