const DAY_IN_MS = 24 * 60 * 60 * 1000

const longFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })
const shortFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' })
const fullFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
const weekdayFormat = new Intl.DateTimeFormat('ko-KR', { weekday: 'short' })

/** Reads an API date (yyyy-MM-dd) as local time. `new Date(value)` would read it as UTC. */
function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** 12월 30일 수요일 */
export function formatLongDate(date: Date): string {
  return longFormat.format(date)
}

/** 12월 30일 */
export function formatDate(value: string): string {
  return shortFormat.format(parseDate(value))
}

/** 2026년 12월 30일 */
export function formatFullDate(value: string): string {
  return fullFormat.format(parseDate(value))
}

/** 12월 30일, from an API timestamp such as createdAt. */
export function formatTimestamp(value: string): string {
  return shortFormat.format(new Date(value))
}

/** 12월 30일 (수) */
export function formatDateWithWeekday(value: string): string {
  const date = parseDate(value)
  return `${shortFormat.format(date)} (${weekdayFormat.format(date)})`
}

/** Whole days from today to an API date. Negative when the date has passed. */
export function daysUntil(value: string, today = new Date()): number {
  const date = parseDate(value)
  const toDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return (toDay(date) - toDay(today)) / DAY_IN_MS
}
