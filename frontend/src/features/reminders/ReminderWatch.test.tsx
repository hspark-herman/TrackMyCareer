import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { addInterview, addJob, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, openJobForm, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { day, NOW } from '@/test/time'

const ALL = { before24h: true, before1h: true, before10m: true }

let shown: FakeNotification[]

/** jsdom has no notifications. */
class FakeNotification {
  static permission = 'granted'
  static requestPermission = () => Promise.resolve(FakeNotification.permission)
  onclick?: () => void
  close = vi.fn()
  readonly title: string
  readonly body?: string
  constructor(title: string, options?: NotificationOptions) {
    this.title = title
    this.body = options?.body
    shown.push(this)
  }
}

beforeEach(() => {
  shown = []
  FakeNotification.permission = 'granted'
  FakeNotification.requestPermission = () => Promise.resolve(FakeNotification.permission)
  vi.stubGlobal('Notification', FakeNotification)
  return () => vi.unstubAllGlobals()
})

const titles = () => shown.map(({ title }) => title)
/** The first check was made when the dashboard was loaded for it. */
const checked = async (times = 1) => {
  await waitFor(() => expect(requestsTo('GET', '/api/dashboard').length).toBeGreaterThanOrEqual(times))
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
}

describe('ReminderWatch', () => {
  it('reminds of an interview and of a deadline, and opens them', async () => {
    const job = addJob({ deadline: `${day(0)}T18:00:00` })
    addInterview(job, `${day(0)}T10:30:00`, { title: '기술 면접', reminders: ALL })
    addInterview(job, `${day(0)}T10:40:00`, { title: '알림 없는 면접' })
    renderApp('/notes')

    await waitFor(() => expect(titles()).toEqual(['면접: 도담페이 · 기술 면접', '공고 마감: 도담페이 · 백엔드 개발자']))
    expect(shown[0].body).toBe('오늘 10:30 · 30분 뒤')

    act(() => shown[0].onclick!())
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/${job.id}?tab=interviews`))
    expect(shown[0].close).toHaveBeenCalled()
    act(() => shown[1].onclick!())
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/${job.id}`))
  })

  it('reminds only once, also in another tab', async () => {
    addInterview(addJob(), `${day(0)}T10:30:00`, { reminders: ALL })
    renderApp('/notes')
    await waitFor(() => expect(shown).toHaveLength(1))

    cleanup()
    sessionStorage.clear()
    renderApp('/notes')
    await checked(2)
    expect(shown).toHaveLength(1)
  })

  it('looks again every minute', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: NOW })
    addInterview(addJob(), `${day(0)}T11:01:00`, { reminders: { ...ALL, before24h: false } })
    renderApp('/notes')
    await vi.waitFor(() => expect(requestsTo('GET', '/api/dashboard')).toHaveLength(1), { interval: 1 })
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(shown).toEqual([])

    act(() => vi.advanceTimersByTime(60_000))
    await vi.waitFor(() => expect(shown).toHaveLength(1), { interval: 1 })
    expect(shown[0].body).toBe('오늘 11:01 · 1시간 뒤')
  })

  it('leaves out archived and applied jobs, and deadlines when they are turned off', async () => {
    const deadline = `${day(0)}T18:00:00`
    addJob({ deadline, appliedStatus: 'APPLIED' })
    addInterview(addJob({ deadline, archivedAt: `${day(-1)}T00:00:00Z` }), `${day(0)}T10:30:00`, { reminders: ALL })
    renderApp('/notes')
    await checked()
    expect(shown).toEqual([])

    cleanup()
    addJob({ deadline })
    db.settings = { ...db.settings, remindDeadline: false }
    renderApp('/notes')
    await checked(2)
    expect(shown).toEqual([])
  })

  it('asks nothing of the server without the permission', async () => {
    FakeNotification.permission = 'default'
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: '메모' })
    await waitFor(() => expect(requestsTo('GET', '/api/settings')).toHaveLength(1))
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(requestsTo('GET', '/api/dashboard')).toEqual([])
  })

  it('says nothing when the server cannot be reached', async () => {
    const fail = vi.fn(() => problem(500, '서버에서 오류가 발생했습니다.'))
    server.use(http.get('/api/dashboard', fail))
    renderApp('/notes')
    await waitFor(() => expect(fail).toHaveBeenCalled())
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(shown).toEqual([])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('entries that are saved after the time of their reminder', () => {
  it('does not remind of a deadline that was just entered', async () => {
    addJob()
    const user = await openJobForm()
    await user.type(screen.getByLabelText(/^공고 제목/), '급한 공고')
    await selectOption(user, screen.getByLabelText(/^회사/), '도담페이')
    await selectDate(user, screen.getByLabelText(/^마감일/), day(0))
    await user.click(screen.getByRole('button', { name: '공고 저장' }))
    await screen.findByRole('heading', { level: 1, name: '급한 공고' })
    const checks = requestsTo('GET', '/api/dashboard').length

    cleanup()
    renderApp('/notes')
    await checked(checks + 1)
    expect(shown).toEqual([])
  })

  it('does not remind of an interview that was just entered, except at the next time', async () => {
    const interview = addInterview(addJob(), `${day(5)}T14:00:00`, { reminders: ALL })
    const user = renderApp(`/interviews/${interview.id}/edit`)
    await selectDateBack(user)
    await user.click(screen.getByRole('button', { name: '변경 저장' }))
    await waitFor(() => expect(db.interviews[0].interviewAt).toMatch(new RegExp(`^${day(0)}T14:00`)))
    await waitFor(() => expect(currentUrl()).not.toContain('edit'))
    const checks = requestsTo('GET', '/api/dashboard').length

    cleanup()
    renderApp('/notes')
    await checked(checks + 1)
    expect(shown).toEqual([])

    cleanup()
    vi.setSystemTime(new Date(`${day(0)}T13:00:10`))
    renderApp('/notes')
    await waitFor(() => expect(shown).toHaveLength(1))
  })

  async function selectDateBack(user: ReturnType<typeof renderApp>) {
    await user.click(await screen.findByLabelText(/^날짜/))
    await screen.findByRole('grid')
    if (!screen.queryByRole('button', { name: /2026년 12월 30일/ })) {
      await user.click(screen.getByRole('button', { name: '이전 달로 이동' }))
    }
    await user.click(screen.getByRole('button', { name: /2026년 12월 30일/ }))
    fireEvent.change(screen.getByLabelText(/^시작 시간/), { target: { value: '14:00' } })
  }
})

describe('the permission in the settings', () => {
  it('is asked for with a button', async () => {
    FakeNotification.permission = 'default'
    FakeNotification.requestPermission = () => {
      FakeNotification.permission = 'granted'
      return Promise.resolve('granted')
    }
    const user = renderApp('/settings')
    expect(await screen.findByText('브라우저에서 허용해야 아래 알림을 받을 수 있습니다.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '알림 허용' }))

    expect(await screen.findByText('허용됨')).toBeInTheDocument()
    expect(screen.getByText('이 브라우저에서 알림을 보여 줍니다.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '알림 허용' })).not.toBeInTheDocument()
  })

  it('explains where to allow notifications that were blocked', async () => {
    FakeNotification.permission = 'denied'
    renderApp('/settings')

    expect(await screen.findByText(/브라우저에서 알림을 차단했습니다/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '알림 허용' })).not.toBeInTheDocument()
  })

  it('says when the browser has no notifications', async () => {
    vi.stubGlobal('Notification', undefined)
    renderApp('/settings')

    expect(await screen.findByText('이 브라우저는 알림을 지원하지 않습니다.')).toBeInTheDocument()
  })
})
