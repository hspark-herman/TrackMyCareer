import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addDraft, addInterview, addJob, backupFile, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, openJobForm, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { day } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const heading = (name: string) => screen.findByRole('heading', { level: 1, name })
const saved = () => requestsTo('PUT', '/api/settings').map(({ body }) => body)

async function openSettings() {
  const user = renderApp('/settings')
  await screen.findByLabelText('시작 화면')
  return user
}

describe('changing settings', () => {
  it('shows what is set', async () => {
    db.settings = {
      startPage: 'INTERVIEWS',
      weekStart: 'MONDAY',
      timeZone: 'Europe/London',
      resumeVersion: 'backend_v3',
      salaryCurrency: 'USD',
      interviewMinutes: 45,
      reminders: { before24h: false, before1h: false, before10m: true },
      remindDeadline: false,
    }
    await openSettings()

    expect(field('시작 화면')).toHaveTextContent('면접')
    expect(field('한 주의 시작')).toHaveTextContent('월요일')
    expect(field('시간대')).toHaveTextContent('런던 (GMT+0)')
    expect(field('이력서 버전')).toHaveValue('backend_v3')
    expect(field('연봉 통화')).toHaveTextContent('달러 ($)')
    expect(field('면접 소요 시간')).toHaveTextContent('45분')
    expect(screen.getByRole('checkbox', { name: '24시간 전' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: '10분 전' })).toBeChecked()
    expect(screen.getByRole('switch', { name: '공고 마감 알림' })).not.toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent('바꾸면 바로 저장됩니다')
  })

  it('saves every change at once', async () => {
    const user = await openSettings()

    await selectOption(user, field('시작 화면'), '모든 공고')
    await selectOption(user, field('연봉 통화'), '유로 (€)')
    await selectOption(user, field('면접 소요 시간'), '90분')

    await waitFor(() =>
      expect(db.settings).toMatchObject({ startPage: 'JOBS', salaryCurrency: 'EUR', interviewMinutes: 90 }),
    )
    expect(saved()).toHaveLength(3)
    expect(screen.getByRole('status')).toHaveTextContent('저장했습니다 · 방금 전')
  })

  it('saves the reminders', async () => {
    const user = await openSettings()

    await user.click(screen.getByRole('checkbox', { name: '24시간 전' }))
    await user.click(screen.getByRole('checkbox', { name: '10분 전' }))
    await user.click(screen.getByRole('switch', { name: '공고 마감 알림' }))

    await waitFor(() => expect(db.settings.remindDeadline).toBe(false))
    expect(db.settings.reminders).toEqual({ before24h: false, before1h: true, before10m: true })
  })

  it('saves the resume version when typing stops, or when the field is left', async () => {
    const user = await openSettings()

    await user.type(field('이력서 버전'), 'backend_v3')
    expect(saved()).toEqual([])
    await waitFor(() => expect(db.settings.resumeVersion).toBe('backend_v3'))
    expect(saved()).toHaveLength(1)

    await user.clear(field('이력서 버전'))
    await user.click(screen.getByRole('link', { name: '메모' }))
    await waitFor(() => expect(db.settings.resumeVersion).toBeNull())
  })

  it('goes back to the earlier value when saving fails, and tries again', async () => {
    server.use(http.put('/api/settings', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const user = await openSettings()

    await selectOption(user, field('한 주의 시작'), '월요일')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('설정을 저장하지 못했습니다')
    expect(alert).toHaveTextContent('서버에서 오류가 발생했습니다.')
    expect(field('한 주의 시작')).toHaveTextContent('일요일')

    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))

    await waitFor(() => expect(db.settings.weekStart).toBe('MONDAY'))
    expect(field('한 주의 시작')).toHaveTextContent('월요일')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps a change that was made while another one failed', async () => {
    let fail = () => {}
    const failed = new Promise<void>((resolve) => (fail = resolve))
    server.use(
      http.put('/api/settings', async () => {
        await failed
        return problem(500, '서버에서 오류가 발생했습니다.')
      }, { once: true }),
    )
    const user = await openSettings()

    await selectOption(user, field('한 주의 시작'), '월요일')
    await selectOption(user, field('시작 화면'), '면접')
    await act(async () => fail())

    await waitFor(() => expect(db.settings.startPage).toBe('INTERVIEWS'))
    expect(db.settings.weekStart).toBe('SUNDAY')
    expect(field('시작 화면')).toHaveTextContent('면접')
    expect(field('한 주의 시작')).toHaveTextContent('일요일')
  })

  it('does not offer settings that could not be loaded', async () => {
    server.use(http.get('/api/settings', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const user = renderApp('/settings')

    await user.click(await screen.findByRole('button', { name: '다시 시도' }))

    expect(await screen.findByLabelText('시작 화면')).toBeInTheDocument()
  })

  it('shows the settings of a restored backup', async () => {
    const backup = backupFile()
    backup.tables.settings = [{ ...db.settings, startPage: 'JOBS' }]
    const user = await openSettings()

    const file = new File([JSON.stringify(backup)], 'backup.json', { type: 'application/json' })
    await user.upload(field('복원할 백업 파일'), file)
    await user.click(await screen.findByRole('button', { name: '복원' }))

    await waitFor(() => expect(field('시작 화면')).toHaveTextContent('모든 공고'))
  })
})

describe('the start page', () => {
  it('opens once per tab, and not from the links to the dashboard', async () => {
    db.settings = { ...db.settings, startPage: 'JOBS' }
    const user = renderApp('/')
    await heading('모든 공고')
    expect(currentUrl()).toMatch(/^\/jobs/)

    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await heading('대시보드')

    // Reloading the page.
    cleanup()
    renderApp('/')
    await heading('대시보드')
    expect(currentUrl()).toBe('/')
  })

  it('does not replace a page that was opened by its address', async () => {
    db.settings = { ...db.settings, startPage: 'INTERVIEWS' }
    const user = renderApp('/notes')
    await heading('메모')

    await user.click(screen.getByRole('link', { name: 'Track My Career 홈' }))

    await heading('대시보드')
    expect(currentUrl()).toBe('/')
  })

  it('is the dashboard while the settings cannot be loaded', async () => {
    server.use(http.get('/api/settings', () => problem(500, '서버에서 오류가 발생했습니다.')))
    renderApp('/')

    await heading('대시보드')
  })
})

describe('the first day of the week', () => {
  it('applies to the interview calendar', async () => {
    db.settings = { ...db.settings, weekStart: 'MONDAY' }
    addInterview(addJob(), `${day(1)}T14:00:00`)
    renderApp('/interviews?view=calendar&month=2026-11')

    await waitFor(() =>
      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        '월', '화', '수', '목', '금', '토', '일',
      ]),
    )
    // The first of November is a Sunday, so it ends the first week.
    const cells = (row: number) =>
      within(screen.getAllByRole('row')[row]).getAllByRole('cell').map((cell) => cell.textContent)
    expect(cells(1)).toEqual(['26', '27', '28', '29', '30', '31', '1'])
    expect(cells(6)).toEqual(['30', '1', '2', '3', '4', '5', '6'])
    expect(screen.getAllByRole('row')).toHaveLength(7)
  })

  it('applies to the date picker', async () => {
    db.settings = { ...db.settings, weekStart: 'MONDAY' }
    const user = await openJobForm()

    await user.click(field(/^마감일/))

    const grid = await screen.findByRole('grid')
    expect(grid.querySelector('th')).toHaveTextContent('월')
  })
})

describe('the values of a new entry', () => {
  it('fills in a new job, without saving a draft of it', async () => {
    db.settings = { ...db.settings, resumeVersion: 'backend_v3', salaryCurrency: 'USD' }
    const user = await openJobForm()

    expect(field(/^이력서 버전/)).toHaveValue('backend_v3')
    expect(screen.getByRole('combobox', { name: /통화/ })).toHaveTextContent('달러 ($)')

    await user.click(screen.getByRole('link', { name: '취소' }))
    await waitFor(() => expect(currentUrl()).toBe('/jobs'))
    expect(db.drafts).toEqual([])
  })

  it('fills in a new interview', async () => {
    db.settings = { ...db.settings, timeZone: 'Europe/London', interviewMinutes: 45 }
    renderApp('/interviews/new')

    expect(await screen.findByLabelText(/^소요 시간/)).toHaveTextContent('45분')
    expect(field('시간대')).toHaveTextContent('런던 (GMT+0)')
  })

  it('changes neither saved entries nor drafts', async () => {
    db.settings = { ...db.settings, resumeVersion: 'backend_v3', interviewMinutes: 45 }
    const job = addJob()
    const interview = addInterview(job, `${day(5)}T14:00:00`)
    const draft = addDraft('JOB', { jobTitle: '서버', resumeVersion: '' })

    renderApp(`/jobs/${job.id}/edit`)
    expect(await screen.findByLabelText(/^이력서 버전/)).toHaveValue('')
    cleanup()
    renderApp(`/jobs/new?draft=${draft.id}`)
    expect(await screen.findByLabelText(/^이력서 버전/)).toHaveValue('')
    cleanup()
    renderApp(`/interviews/${interview.id}/edit`)
    expect(await screen.findByLabelText(/^소요 시간/)).toHaveTextContent('60분')
  })

  it('starts with the usual values when the settings cannot be loaded', async () => {
    server.use(http.get('/api/settings', () => problem(500, '서버에서 오류가 발생했습니다.')))
    await openJobForm()

    expect(screen.getByRole('combobox', { name: /통화/ })).toHaveTextContent('원 (₩)')
  })
})
