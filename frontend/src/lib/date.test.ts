import { describe, expect, it } from 'vitest'

import { daysUntil, formatDate, formatDateWithWeekday, formatFullDate, parseDate, toApiDate } from './date'

describe('date', () => {
  it('formats API dates without shifting the day', () => {
    expect(formatDate('2027-01-02')).toBe('1월 2일')
    expect(formatDateWithWeekday('2027-01-02')).toBe('1월 2일 (토)')
    expect(formatFullDate('2027-01-02')).toBe('2027년 1월 2일')
  })

  it('writes back the same API date', () => {
    expect(toApiDate(parseDate('2027-01-02'))).toBe('2027-01-02')
    expect(toApiDate(new Date(2026, 11, 30, 23, 59))).toBe('2026-12-30')
  })

  it.each([
    ['2026-12-29', -1],
    ['2026-12-30', 0],
    ['2026-12-31', 1],
    ['2027-01-06', 7],
  ])('counts the days until %s, whatever the time of day', (date, expected) => {
    expect(daysUntil(date, new Date(2026, 11, 30, 0, 0))).toBe(expected)
    expect(daysUntil(date, new Date(2026, 11, 30, 23, 59))).toBe(expected)
  })
})
