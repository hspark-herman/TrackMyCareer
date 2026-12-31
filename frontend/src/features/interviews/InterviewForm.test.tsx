import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addInterview, addJob, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { dateTime, day, timestamp } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const save = () => button(/^(면접 일정 저장|변경 저장|다시 저장)$/)
const setTime = (value: string) => fireEvent.change(field(/^시작 시간/), { target: { value } })
const savedInterview = (id: number) => requestsTo('PUT', `/api/interviews/${id}`)[0].body

/** The date and time of a new interview, which every test needs. */
async function fillIn(user: ReturnType<typeof renderApp>, date = day(9), time = '16:30') {
  await user.click(await screen.findByRole('button', { name: '기술' }))
  await user.type(field(/^제목/), '기술 면접')
  await selectDate(user, field(/^날짜/), date)
  setTime(time)
}

describe('adding an interview', () => {
  it('saves every field and goes back to the interviews of the job', async () => {
    const job = addJob()
    const user = renderApp(`/interviews/new?jobId=${job.id}`)

    expect(await screen.findByRole('heading', { level: 1, name: '면접 추가' })).toBeInTheDocument()
    await waitFor(() => expect(field(/^공고 \*/)).toHaveTextContent('도담페이 · 백엔드 개발자'))
    await fillIn(user)
    await selectOption(user, field(/^단계/), '4단계 중 2단계')
    await selectOption(user, field(/^소요 시간/), '90분')
    await user.click(button('현장 방문'))
    await user.type(field(/^주소/), '서울 성수')
    await user.type(field(/^면접관/), '김서연{Enter}https://linkedin.com/in/gil-dong-hong{Enter}')
    await selectOption(user, screen.getByRole('combobox', { name: '김서연 역할' }), '개발 리드')
    await user.type(field(/^준비 메모/), '복습할 것')
    expect(screen.getByText('5자')).toBeInTheDocument()
    // The first two come from the settings.
    await user.click(within(screen.getByRole('group', { name: '미리 알림' })).getByLabelText('1시간 전'))
    await user.click(save())

    await screen.findByText('1월 8일 (금) 16:30')
    expect(currentUrl()).toBe(`/jobs/${job.id}?tab=interviews`)
    expect(requestsTo('POST', '/api/interviews')[0].body).toEqual({
      jobId: job.id,
      type: 'TECHNICAL',
      title: '기술 면접',
      stage: 2,
      stageTotal: 4,
      enteredAt: `${day(9)}T16:30`,
      timeZone: 'Asia/Seoul',
      durationMinutes: 90,
      format: 'ON_SITE',
      place: '서울 성수',
      prepNote: '복습할 것',
      review: null,
      result: null,
      resultDate: null,
      interviewers: [
        { name: '김서연', role: '개발 리드' },
        { name: 'Gil Dong Hong', role: null },
      ],
      rejectJob: false,
      reminders: { before24h: true, before1h: false, before10m: false },
    })
  })

  it('offers every job that is not archived when none was given', async () => {
    addJob()
    addJob({ jobTitle: '보관한 공고', archivedAt: timestamp(-1) })
    const other = addJob({ jobTitle: '서버 개발자', company: addCompany('새롬모빌리티') })
    const user = renderApp('/interviews/new')

    expect(await screen.findByRole('heading', { level: 1, name: '면접 일정 추가' })).toBeInTheDocument()
    await user.click(field(/^공고 \*/))
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      '도담페이 · 백엔드 개발자',
      '새롬모빌리티 · 서버 개발자',
    ])
    await user.click(screen.getByRole('option', { name: '새롬모빌리티 · 서버 개발자' }))
    await fillIn(user)
    await user.click(save())

    // It was opened from the list of all interviews.
    expect(await screen.findByRole('heading', { name: '1월 8일 (금)' })).toBeInTheDocument()
    expect(currentUrl()).toBe('/interviews')
    expect(requestsTo('POST', '/api/interviews')[0].body).toMatchObject({ jobId: other.id })
  })

  it('leads to the fields to correct, with the date and the time apart', async () => {
    const job = addJob()
    server.use(
      http.post('/api/interviews', () =>
        problem(400, '입력값을 확인해 주세요.', { type: '면접 유형을 선택해 주세요.', enteredAt: '면접 일시를 입력해 주세요.' }),
      ),
    )
    const user = renderApp(`/interviews/new?jobId=${job.id}`)
    await selectDate(user, await screen.findByLabelText(/^날짜/), day(1))
    await user.click(save())

    const summary = await screen.findByRole('alert')
    expect(within(summary).getAllByRole('button').map((item) => item.textContent)).toEqual(['유형', '시작 시간'])
    // The first one gets the focus, although it is not a native control.
    await waitFor(() => expect(screen.getByRole('group', { name: /^유형/ })).toHaveFocus())
    expect(screen.getByRole('group', { name: /^유형/ })).toHaveAccessibleDescription('면접 유형을 선택해 주세요.')
    expect(field(/^시작 시간/)).toHaveAccessibleDescription('면접 일시를 입력해 주세요.')
    expect(field(/^날짜/)).not.toHaveAttribute('aria-invalid')
  })

  it('keeps the input when saving fails, with the interviewers', async () => {
    const job = addJob()
    // Nothing reaches the server, not even a draft.
    server.use(...['/api/interviews', '/api/drafts'].map((path) => http.post(path, () => HttpResponse.error())))
    let user = renderApp(`/interviews/new?jobId=${job.id}`)
    await fillIn(user)
    await user.type(field(/^면접관/), '김서연{Enter}')
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('면접 일정을 저장하지 못했습니다.')

    cleanup()
    server.resetHandlers()
    user = renderApp(`/interviews/new?jobId=${job.id}`)
    await user.click(await screen.findByRole('button', { name: '이어서 작성' }))
    expect(field(/^제목/)).toHaveValue('기술 면접')
    expect(button('김서연 빼기')).toBeInTheDocument()
    await user.click(save())
    await screen.findByText('1월 8일 (금) 16:30')
    expect(localStorage).toHaveLength(0)
  })

  it('asks before leaving when not even a draft can be saved', async () => {
    const job = addJob()
    server.use(http.post('/api/drafts', () => HttpResponse.error()))
    const user = renderApp(`/interviews/new?jobId=${job.id}`)
    await user.type(await screen.findByLabelText(/^제목/), '기술 면접')
    await user.click(screen.getByRole('link', { name: '취소' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent('도담페이 면접 일정에 저장하지 않은 변경이 있습니다.')
    await user.click(button('저장 안 함'))
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/${job.id}?tab=interviews`))
  })
})

describe('the time of an interview', () => {
  it('says when it is and warns about an overlap, but allows it', async () => {
    const job = addJob()
    addInterview(job, dateTime(9, '16:00'), { title: '최종 면접' })
    const user = renderApp(`/interviews/new?jobId=${job.id}`)

    expect(await screen.findByText('날짜와 시간을 정하면 다른 면접과 겹치는지 확인합니다.')).toBeInTheDocument()
    await fillIn(user)
    expect(screen.getByText('1월 8일 (금) 16:30 ~ 17:30 · 9일 뒤')).toBeInTheDocument()
    expect(
      await screen.findByText('16:00 도담페이 최종 면접(60분)과 시간이 겹칩니다. 그래도 저장할 수 있습니다.'),
    ).toBeInTheDocument()

    setTime('17:00')
    expect(await screen.findByText('다른 면접과 겹치지 않습니다.')).toBeInTheDocument()
    expect(screen.queryByText(/시간이 겹칩니다/)).not.toBeInTheDocument()
  })

  it('counts further overlaps', async () => {
    const job = addJob()
    addInterview(job, dateTime(9, '16:00'), { title: '최종 면접' })
    addInterview(job, dateTime(9, '16:30'))
    addInterview(job, dateTime(9, '17:00'))
    const user = renderApp(`/interviews/new?jobId=${job.id}`)
    await fillIn(user)

    expect(await screen.findByText(/^16:00 도담페이 최종 면접\(60분\) 외 2건과 시간이 겹칩니다\./)).toBeInTheDocument()
  })

  it('converts a time from another zone, and shows it again as it was entered', async () => {
    const job = addJob()
    const user = renderApp(`/interviews/new?jobId=${job.id}`)
    await fillIn(user)
    await selectOption(user, field('시간대'), '런던 (GMT+0)')

    expect(await screen.findByText('서울 시간 1월 9일 (토) 01:30 ~ 02:30 · 10일 뒤')).toBeInTheDocument()
    await user.click(save())
    await screen.findByText('1월 9일 (토) 01:30')

    cleanup()
    renderApp(`/interviews/${db.interviews[0].id}/edit`)
    expect(await screen.findByLabelText(/^시작 시간/)).toHaveValue('16:30')
    expect(field(/^날짜/)).toHaveTextContent('2027년 1월 8일')
    expect(field('시간대')).toHaveTextContent('런던 (GMT+0)')
  })

  it('does not overlap itself', async () => {
    const job = addJob()
    const interview = addInterview(job, dateTime(1))
    renderApp(`/interviews/${interview.id}/edit`)

    expect(await screen.findByText('다른 면접과 겹치지 않습니다.')).toBeInTheDocument()
  })
})

describe('editing an interview', () => {
  it('starts with the saved values and changes only what was changed', async () => {
    const job = addJob()
    const interview = addInterview(job, dateTime(1), {
      title: '기술 면접 2차',
      durationMinutes: 75,
      place: 'https://meet.example.com/1',
      interviewers: [{ name: '김서연', role: '기술 이사' }],
      stage: 3,
      stageTotal: 5,
    })
    const user = renderApp(`/interviews/${interview.id}/edit`)

    expect(await screen.findByRole('heading', { level: 1, name: '면접 수정' })).toBeInTheDocument()
    expect(button('기술')).toHaveAttribute('aria-pressed', 'true')
    expect(field(/^회의 링크/)).toHaveValue('https://meet.example.com/1')
    // Not among the usual choices, but saved.
    expect(field(/^소요 시간/)).toHaveTextContent('75분')
    expect(field(/^단계/)).toHaveTextContent('5단계 중 3단계')
    expect(screen.getByRole('combobox', { name: '김서연 역할' })).toHaveTextContent('기술 이사')
    expect(screen.queryByRole('group', { name: '면접 결과' })).not.toBeInTheDocument()

    await user.click(button('김서연 빼기'))
    await user.click(save())
    await screen.findByText('기술 면접 2차')
    expect(savedInterview(interview.id)).toMatchObject({
      title: '기술 면접 2차',
      durationMinutes: 75,
      stage: 3,
      stageTotal: 5,
      enteredAt: dateTime(1).slice(0, 16),
      interviewers: [],
    })
  })

  it('records the result of a past interview', async () => {
    const job = addJob()
    const interview = addInterview(job, dateTime(-8), { prepNote: '전에 쓴 메모' })
    const user = renderApp(`/interviews/${interview.id}/edit`)

    const results = within(await screen.findByRole('group', { name: '면접 결과' }))
    expect(screen.queryByRole('group', { name: '미리 알림' })).not.toBeInTheDocument()
    expect(results.getByRole('button', { name: '대기' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/^아직 결과를 받지 못한 면접입니다/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/^결과 받은 날/)).not.toBeInTheDocument()
    expect(screen.queryByText(/겹치/)).not.toBeInTheDocument()

    await user.click(results.getByRole('button', { name: '통과' }))
    expect(screen.getByRole('link', { name: '다음 면접 추가' })).toHaveAttribute('href', `/interviews/new?jobId=${job.id}`)
    await selectDate(user, field(/^결과 받은 날/), day(-1))
    await user.type(field(/^면접 후기/), '잘함')
    await user.click(save())

    await screen.findByText('잘함')
    expect(savedInterview(interview.id)).toMatchObject({ result: 'PASSED', resultDate: day(-1), review: '잘함', rejectJob: false })
    expect(job.appliedStatus).toBe('SAVED')
  })

  it('rejects the job only when the box is checked', async () => {
    const job = addJob({ appliedStatus: 'INTERVIEWING' })
    const interview = addInterview(job, dateTime(-8))
    const user = renderApp(`/interviews/${interview.id}/edit`)

    await user.click(await screen.findByRole('button', { name: '탈락' }))
    const box = await screen.findByRole('checkbox', { name: '공고 상태도 불합격으로 바꾸기' })
    expect(box).not.toBeChecked()
    await user.click(box)
    await user.click(save())

    await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })
    expect(savedInterview(interview.id)).toMatchObject({ result: 'FAILED', rejectJob: true })
    expect(job.appliedStatus).toBe('REJECTED')
  })

  it('does not offer to reject a job that has ended', async () => {
    const job = addJob({ appliedStatus: 'WITHDRAWN' })
    const interview = addInterview(job, dateTime(-8), { result: 'FAILED' })
    renderApp(`/interviews/${interview.id}/edit`)

    expect(await screen.findByRole('button', { name: '탈락' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('does not reject the job when the result was changed back', async () => {
    const job = addJob({ appliedStatus: 'INTERVIEWING' })
    const interview = addInterview(job, dateTime(-8))
    const user = renderApp(`/interviews/${interview.id}/edit`)
    await user.click(await screen.findByRole('button', { name: '탈락' }))
    await user.click(await screen.findByRole('checkbox'))
    await user.click(button('대기'))
    await user.click(save())

    await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })
    expect(savedInterview(interview.id)).toMatchObject({ result: null, resultDate: null, rejectJob: false })
  })

  it('asks for what old interviews do not have, and keeps the job of an archived one', async () => {
    const job = addJob({ archivedAt: timestamp(-1) })
    const interview = addInterview(job, dateTime(-8), { type: null, format: null })
    renderApp(`/interviews/${interview.id}/edit`)

    await waitFor(() => expect(field(/^공고 \*/)).toHaveTextContent('도담페이 · 백엔드 개발자'))
    const types = within(screen.getByRole('group', { name: /^유형/ }))
    types.getAllByRole('button').forEach((type) => expect(type).toHaveAttribute('aria-pressed', 'false'))
    expect(field(/^장소/)).toBeInTheDocument()
  })

  it('says that an interview does not exist', async () => {
    renderApp('/interviews/999/edit')
    expect(await screen.findByText('면접을 찾을 수 없습니다')).toBeInTheDocument()
  })
})
