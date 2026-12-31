import { formatSalary } from '@/features/jobs/salary'
import { daysUntil, formatDayDistance, formatDaysAgo, toApiDate } from '@/lib/date'

import type { CompanySummary } from './types'

/** The number of jobs in progress: applied, interviewing, or with an offer. */
export function countActive({ statusCounts }: Pick<CompanySummary, 'statusCounts'>): number {
  return (statusCounts.APPLIED ?? 0) + (statusCounts.INTERVIEWING ?? 0) + (statusCounts.OFFER ?? 0)
}

export function formatCompanySalary({ salaryCurrency, salaryMin, salaryMax }: CompanySummary): string | null {
  return formatSalary({ salaryCurrency, salaryMin, salaryMax, salaryRange: null })
}

/** 03 */
export const twoDigits = (count: number) => String(count).padStart(2, '0')

/** 오늘, 내일, 9일 뒤, or 3주 뒤 from two weeks on */
export function formatDue(deadline: string): string {
  const days = daysUntil(deadline)
  return days < 14 ? formatDayDistance(deadline) : `${Math.round(days / 7)}주 뒤`
}

/** 오늘, 어제, or 8일 전 */
export function formatActivity(timestamp: string): string {
  return formatDaysAgo(toApiDate(new Date(timestamp)))
}
