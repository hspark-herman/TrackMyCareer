/** Today in every test: Wednesday 30 December 2026, so that deadlines cross into the next year. */
export const NOW = new Date(2026, 11, 30, 10)

/** An API date, as days from today. */
export function day(offset: number): string {
  const date = new Date(2026, 11, 30 + offset)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** An API timestamp, as days from today. */
export function timestamp(offset: number): string {
  return new Date(2026, 11, 30 + offset, 9).toISOString()
}

/** An API date and time without a time zone, as days from today. */
export function dateTime(offset: number, time = '14:00'): string {
  return `${day(offset)}T${time}:00`
}
