import { describe, expect, it } from 'vitest'

import type { UpcomingInterview } from '@/features/dashboard/types'

import { deadlineReminder, interviewReminder } from './reminders'

const INTERVIEW: UpcomingInterview = {
  id: 5,
  interviewAt: '2026-12-31T14:00:00',
  title: '기술 면접',
  jobId: 8,
  jobTitle: '백엔드 개발자',
  companyName: '도담페이',
  jobDescriptionStart: null,
  reminders: { before24h: true, before1h: true, before10m: true },
}

const JOB = { id: 8, jobTitle: '백엔드 개발자', companyName: '도담페이', deadline: '2026-12-31T18:00:00' }

const at = (time: string) => new Date(`2026-12-${time}`)

describe('interviewReminder', () => {
  const body = (time: string, interview = INTERVIEW) => interviewReminder(interview, at(time))?.body

  it('is due from the chosen time until the interview starts', () => {
    expect(body('30T13:59:59')).toBeUndefined()
    expect(interviewReminder(INTERVIEW, at('30T14:00:30'))).toMatchObject({
      title: '면접: 도담페이 · 기술 면접',
      body: '내일 14:00 · 1일 뒤',
      path: '/jobs/8?tab=interviews',
    })
    expect(body('31T13:59:30')).toBe('오늘 14:00 · 1분 뒤')
    expect(body('31T14:00:00')).toBeUndefined()
  })

  it('is only the latest one when several were missed', () => {
    const key = (time: string) => interviewReminder(INTERVIEW, at(time))?.key
    expect(key('30T15:00:00')).toBe(key('31T12:59:00'))
    expect(key('31T13:00:00')).not.toBe(key('31T12:59:00'))
    expect(key('31T13:50:00')).not.toBe(key('31T13:49:00'))
  })

  it('leaves out what was not chosen', () => {
    const reminders = { before24h: false, before1h: true, before10m: false }
    expect(body('31T12:59:00', { ...INTERVIEW, reminders })).toBeUndefined()
    expect(body('31T13:00:00', { ...INTERVIEW, reminders })).toBe('오늘 14:00 · 1시간 뒤')
  })

  it('is a new one when the interview was moved', () => {
    const moved = { ...INTERVIEW, interviewAt: '2026-12-31T15:00:00' }
    expect(interviewReminder(moved, at('30T16:00'))?.key).not.toBe(interviewReminder(INTERVIEW, at('30T16:00'))?.key)
  })
})

describe('deadlineReminder', () => {
  it('is due one day before the deadline, whose own minute still counts', () => {
    expect(deadlineReminder(JOB, at('30T17:59:59'))).toBeUndefined()
    expect(deadlineReminder(JOB, at('30T18:00:00'))).toMatchObject({
      title: '공고 마감: 도담페이 · 백엔드 개발자',
      body: '내일 18:00까지 지원할 수 있습니다.',
      path: '/jobs/8',
    })
    expect(deadlineReminder(JOB, at('31T18:00:59'))).toBeDefined()
    expect(deadlineReminder(JOB, at('31T18:01:00'))).toBeUndefined()
  })

  it('does not show the end of the day as a time', () => {
    expect(deadlineReminder({ ...JOB, deadline: '2026-12-31T23:59:00' }, at('31T09:00:00'))?.body).toBe(
      '오늘까지 지원할 수 있습니다.',
    )
  })

  it('needs a deadline', () => {
    expect(deadlineReminder({ ...JOB, deadline: null }, at('31T09:00:00'))).toBeUndefined()
  })
})
