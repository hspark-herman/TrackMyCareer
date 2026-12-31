const DAY_IN_MS = 24 * 60 * 60 * 1000

const longFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })
const shortFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' })
const fullFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
const weekdayFormat = new Intl.DateTimeFormat('ko-KR', { weekday: 'short' })

/** Reads an API date (yyyy-MM-dd), or the day of an API date and time, as local time. `new Date(value)` would read a date as UTC. */
export function parseDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Writes a local date as an API date (yyyy-MM-dd). `toISOString` would use the UTC day. */
export function toApiDate(date: Date): string {
  const pad = (value: number, length: number) => String(value).padStart(length, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`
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

/** 12월 30일 (수) 21:10, from an API timestamp. */
export function formatTimestampWithTime(value: string): string {
  const date = new Date(value)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${formatDateWithWeekday(toApiDate(date))} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 오늘 10:40, 어제 21:12, or 12월 26일 13:05, from an API timestamp that has passed. */
export function formatPastTime(value: string, now = new Date()): string {
  const date = new Date(value)
  const day = toApiDate(date)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${['오늘', '어제'][-daysUntil(day, now)] ?? formatDate(day)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 방금 전, 20분 전, or the day and the time after an hour, from an API timestamp. */
export function formatSavedTime(value: string, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(value).getTime()) / (60 * 1000))
  if (minutes < 1) return '방금 전'
  return minutes < 60 ? `${minutes}분 전` : formatPastTime(value, now)
}

/** 오늘, 어제, or 8일 전, for an API date that has passed. */
export function formatDaysAgo(value: string, now = new Date()): string {
  const days = -daysUntil(value, now)
  return ['오늘', '어제'][days] ?? `${days}일 전`
}

/** 3일 전, 어제, 오늘, 내일, 모레, or 9일 뒤 */
export function formatDayDistance(value: string, now = new Date()): string {
  const days = daysUntil(value, now)
  return days <= 0 ? formatDaysAgo(value, now) : (['내일', '모레'][days - 1] ?? `${days}일 뒤`)
}

/** 12월 30일 (수) */
export function formatDateWithWeekday(value: string): string {
  const date = parseDate(value)
  return `${shortFormat.format(date)} (${weekdayFormat.format(date)})`
}

/** Reads an API date and time (yyyy-MM-ddTHH:mm:ss), which has no time zone, as local time. */
export function parseDateTime(value: string): Date {
  const [hours, minutes] = value.slice(11).split(':').map(Number)
  const date = parseDate(value.slice(0, 10))
  date.setHours(hours, minutes)
  return date
}

/** 14:00 */
export function formatTime(value: string): string {
  return value.slice(11, 16)
}

/** " 18:00", to put after the day of a deadline. Empty for 23:59, which only means the end of the day. */
export function formatDeadlineTime(value: string): string {
  const time = formatTime(value)
  return time === '23:59' ? '' : ` ${time}`
}

/** 12월 30일 (수) 14:00 */
export function formatDateTime(value: string): string {
  return `${formatDateWithWeekday(value.slice(0, 10))} ${formatTime(value)}`
}

/** 1월 8일 (금) 16:30 ~ 17:30 */
export function formatTimeRange(start: string, minutes: number): string {
  const end = parseDateTime(start)
  end.setMinutes(end.getMinutes() + minutes)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${formatDateTime(start)} ~ ${pad(end.getHours())}:${pad(end.getMinutes())}`
}

/** 오늘, 내일, 모레, or 1월 6일, for a date and time that has not passed. */
export function formatRelativeDay(value: string, now = new Date()): string {
  const date = value.slice(0, 10)
  return ['오늘', '내일', '모레'][daysUntil(date, now)] ?? formatDate(date)
}

/** 1일 18시간 55분 남음, or with another word at the end, such as 뒤. */
export function formatTimeLeft(value: string, now = new Date(), ending = '남음'): string {
  const total = Math.floor((parseDateTime(value).getTime() - now.getTime()) / (60 * 1000))
  if (total < 1) return '곧 시작'
  const days = Math.floor(total / (24 * 60))
  const hours = Math.floor(total / 60) % 24
  const parts = [days > 0 && `${days}일`, hours > 0 && `${hours}시간`, total % 60 > 0 && `${total % 60}분`]
  return `${parts.filter(Boolean).join(' ')} ${ending}`
}

/** Whole days from today to an API date. Negative when the date has passed. */
export function daysUntil(value: string, today = new Date()): number {
  const date = parseDate(value)
  const toDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return (toDay(date) - toDay(today)) / DAY_IN_MS
}
