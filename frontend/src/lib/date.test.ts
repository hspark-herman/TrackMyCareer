import { describe, expect, it } from 'vitest'

import {
  daysUntil,
  formatDate,
  formatDateTime,
  formatDateWithWeekday,
  formatDayDistance,
  formatDaysAgo,
  formatFullDate,
  formatPastTime,
  formatRelativeDay,
  formatTimeLeft,
  formatTimestampWithTime,
  parseDate,
  toApiDate,
} from './date'

describe('date', () => {
  it('says when something was, with the time', () => {
    const now = new Date(2026, 11, 30, 10)
    const at = (...parts: [number, number, number, number, number]) => formatPastTime(new Date(...parts).toISOString(), now)
    expect(at(2026, 11, 30, 9, 5)).toBe('오늘 09:05')
    expect(at(2026, 11, 29, 23, 59)).toBe('어제 23:59')
    expect(at(2026, 11, 26, 13, 5)).toBe('12월 26일 13:05')
  })

  it('formats API dates without shifting the day', () => {
    expect(formatDate('2027-01-02')).toBe('1월 2일')
    expect(formatDateWithWeekday('2027-01-02')).toBe('1월 2일 (토)')
    expect(formatFullDate('2027-01-02')).toBe('2027년 1월 2일')
  })

  it.each([
    ['2026-12-20T18:00', '10일 전'],
    ['2026-12-29', '어제'],
    ['2026-12-30T00:10', '오늘'],
    ['2026-12-31', '내일'],
    ['2027-01-01', '모레'],
    ['2027-01-08', '9일 뒤'],
  ])('says how far %s is', (value, expected) => {
    expect(formatDayDistance(value)).toBe(expected)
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

  it('formats an API date and time as local time', () => {
    expect(formatDateTime('2027-01-02T09:05:00')).toBe('1월 2일 (토) 09:05')
  })

  it('says when something in the past was', () => {
    const now = new Date(2026, 11, 30, 10)
    expect(['2026-12-30', '2026-12-29', '2026-12-22'].map((date) => formatDaysAgo(date, now))).toEqual([
      '오늘',
      '어제',
      '8일 전',
    ])
    expect(formatTimestampWithTime(new Date(2026, 11, 28, 21, 5).toISOString())).toBe('12월 28일 (월) 21:05')
  })

  it.each([
    ['2026-12-30T10:00:30', '오늘', '곧 시작'],
    ['2026-12-30T10:45:00', '오늘', '45분 남음'],
    ['2026-12-31T00:00:00', '내일', '14시간 남음'],
    ['2027-01-01T11:05:00', '모레', '2일 1시간 5분 남음'],
    ['2027-01-02T10:00:00', '1월 2일', '3일 남음'],
  ])('says when %s is and how long is left', (value, day, timeLeft) => {
    const now = new Date(2026, 11, 30, 10)
    expect(formatRelativeDay(value, now)).toBe(day)
    expect(formatTimeLeft(value, now)).toBe(timeLeft)
  })
})
