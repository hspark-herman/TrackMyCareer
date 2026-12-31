import { parseDate } from '@/lib/date'

/** The zone of every stored time. */
export const LOCAL_ZONE = 'Asia/Seoul'

const CITIES: Record<string, string> = {
  [LOCAL_ZONE]: '서울',
  'Asia/Singapore': '싱가포르',
  'Europe/London': '런던',
  'America/New_York': '뉴욕',
  'America/Los_Angeles': '샌프란시스코',
}

/** 런던 */
export const cityOf = (zone: string) => CITIES[zone] ?? zone

/** The zones to choose from. Their offsets are those of the given day, because summer time changes them. */
export function timeZoneOptions(day: string, selected: string) {
  const date = day ? parseDate(day) : new Date()
  return [...new Set([...Object.keys(CITIES), selected])].map((zone) => ({
    value: zone,
    label: `${cityOf(zone)} (${offsetOf(zone, date)})`,
  }))
}

/** GMT+9 */
function offsetOf(timeZone: string, date: Date): string {
  const options = { timeZone, timeZoneName: 'shortOffset' } as Intl.DateTimeFormatOptions
  const parts = new Intl.DateTimeFormat('en-US', options).formatToParts(date)
  const offset = parts.find(({ type }) => type === 'timeZoneName')?.value ?? ''
  return offset === 'GMT' ? 'GMT+0' : offset
}
