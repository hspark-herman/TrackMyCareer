import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addInterview, addJob, addNote, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { dateTime, day, timestamp } from '@/test/time'

type User = ReturnType<typeof renderApp>

async function chooseFromMenu(user: User, menu: string, item: '수정' | '삭제') {
  await user.click(await screen.findByRole('button', { name: menu }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
  return within(await screen.findByRole(item === '수정' ? 'dialog' : 'alertdialog'))
}

const dialogsClosed = () =>
  waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

const shownRecords = (section: '면접' | '메모') =>
  within(screen.getByRole('region', { name: section }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent)

const pipeline = () => within(screen.getByRole('region', { name: '지원 진행 단계' }))
const steps = () => pipeline().getAllByRole('listitem').map((item) => item.textContent)
const tab = (name: string) => within(screen.getByRole('group', { name: '공고 상세 항목' })).getByRole('button', { name })

describe('JobDetailPage', () => {
  it('shows the job, with a dash for what is missing', async () => {
    const job = addJob({
      company: addCompany('도담페이', '핀테크 회사', '결제 인프라'),
      jobUrl: 'https://example.com/jobs/1',
      jobDescription: '첫 줄\n둘째 줄',
      deadline: dateTime(3, '18:00'),
      location: '서울 성수',
      workType: 'HYBRID',
      salaryCurrency: 'KRW',
      salaryMin: 55_000_000,
      salaryRange: '예전 글자',
    })
    renderApp(`/jobs/${job.id}`)

    expect(await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })).toBeInTheDocument()
    expect(screen.getByText('서울 성수 · 하이브리드')).toBeInTheDocument()
    const facts = screen.getAllByRole('term').map((term) => `${term.textContent}: ${term.nextSibling?.textContent}`)
    expect(facts).toEqual([
      '상태: 저장',
      '지원일: –',
      '마감일: D-32027년 1월 2일 18:00',
      '공고 URL: example.com/jobs/1',
      '출처: –',
      '연봉: 5,500만 원 이상',
    ])
    expect(screen.getByRole('link', { name: 'example.com/jobs/1' })).toHaveAttribute('href', 'https://example.com/jobs/1')
    // Text that is not Markdown keeps its lines.
    expect(screen.getByText(/첫 줄/).innerHTML).toBe('첫 줄<br>\n둘째 줄')
    expect(screen.getByText(/아직 자기소개서가 없습니다/)).toBeInTheDocument()
    expect(screen.getByText('결제 인프라 · 5,500만 원 이상')).toBeInTheDocument()
    expect(screen.getByText('핀테크 회사')).toBeInTheDocument()
    expect(await screen.findByText('아직 등록한 면접이 없습니다.')).toBeInTheDocument()
    expect(await screen.findByText('아직 등록한 메모가 없습니다.')).toBeInTheDocument()
  })

  it('shows the job description as Markdown, below the headings of the page', async () => {
    const job = addJob({ jobDescription: '# 담당 업무\n- **결제** API\n\n[지원 안내](https://example.com) <b>태그</b>' })
    renderApp(`/jobs/${job.id}`)

    expect(await screen.findByRole('heading', { level: 3, name: '담당 업무' })).toBeInTheDocument()
    expect(screen.getByText('결제').tagName).toBe('STRONG')
    expect(screen.getByRole('link', { name: '지원 안내' })).toHaveAttribute('target', '_blank')
    // HTML is not run.
    expect(screen.getByText(/<b>태그<\/b>/)).toBeInTheDocument()
  })

  it('keeps the open tab in the URL, and still returns to the filtered list', async () => {
    const job = addJob({ jobDescription: '공고 전문' })
    addInterview(job, dateTime(1))
    const user = renderApp('/jobs?status=SAVED')

    await user.click(await screen.findByRole('link', { name: '백엔드 개발자' }))
    await user.click(await screen.findByRole('button', { name: '면접 1개' }))
    expect(currentUrl()).toBe(`/jobs/${job.id}?tab=interviews`)
    expect(tab('면접 1개')).toHaveAttribute('aria-pressed', 'true')
    expect(shownRecords('면접')).toHaveLength(1)
    expect(screen.queryByText('공고 전문')).not.toBeInTheDocument()

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: '모든 공고' }))
    await screen.findByText('1건 중 1–1')
    expect(currentUrl()).toBe('/jobs?status=SAVED')
  })

  it('opens the tab in the URL, or the overview when it is not known', async () => {
    const job = addJob({ coverLetter: '제출한 글', resumeVersion: 'v3' })
    renderApp(`/jobs/${job.id}?tab=cover`)
    expect(await screen.findByText('제출한 글')).toBeInTheDocument()
    expect(screen.getByText('보낸 이력서 v3')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '지원 정보' })).not.toBeInTheDocument()

    cleanup()
    renderApp(`/jobs/${job.id}?tab=nope`)
    expect(await screen.findByRole('region', { name: '지원 정보' })).toBeInTheDocument()
  })

  it('says that a job was not archived', async () => {
    server.use(http.put('/api/jobs/:id/archive', () => HttpResponse.error()))
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '보관' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('공고를 보관하지 못했습니다')
    expect(alert).toHaveTextContent('서버에 연결하지 못했습니다.')
    expect(screen.getByRole('button', { name: '보관' })).toBeInTheDocument()
  })

  it('says what goes with a deleted job, then returns to the list', async () => {
    const job = addJob()
    addInterview(job, dateTime(1))
    addNote(job, '메모 1', timestamp(-1))
    addNote(job, '메모 2', timestamp(-2))
    addJob({ jobTitle: '남는 공고' })
    const user = renderApp(`/jobs/${job.id}`)

    await screen.findByText('메모 2')
    await user.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = within(await screen.findByRole('alertdialog', { name: '이 공고를 삭제할까요?' }))
    expect(dialog.getByText(/면접 1건, 메모 2건이 함께 삭제됩니다/)).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: '취소' })).toHaveFocus()
    await user.click(dialog.getByRole('button', { name: '삭제' }))

    expect(await screen.findByText('남는 공고')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs')
    expect(db.jobs).toHaveLength(1)
  })
})

describe('status', () => {
  it('says that a deadline earlier today has passed', async () => {
    const job = addJob({ deadline: dateTime(0, '09:00'), expired: true })
    renderApp(`/jobs/${job.id}`)

    await screen.findByRole('button', { name: '지원 완료로 변경' })
    expect(steps()[1]).toBe('2지원 완료12월 30일 마감됨')
    expect(screen.getByText('만료')).toBeInTheDocument()
  })

  it('moves a saved job on step by step, and undoes each step', async () => {
    const job = addJob({ deadline: dateTime(3, '23:59') })
    const user = renderApp(`/jobs/${job.id}`)

    await screen.findByRole('button', { name: '지원 완료로 변경' })
    expect(steps()).toEqual(['저장12월 23일', '2지원 완료D-3 · 1월 2일 마감', '3면접 진행–', '4오퍼–'])
    expect(pipeline().queryByRole('button', { name: '불합격' })).not.toBeInTheDocument()

    await user.click(pipeline().getByRole('button', { name: '지원 완료로 변경' }))
    expect(await screen.findByText('상태를 지원 완료로 바꾸고 지원일을 오늘로 채웠습니다.')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: '면접 진행으로 변경' }))
    expect(await screen.findByText('상태를 면접 진행으로 바꿨습니다.')).toBeInTheDocument()
    await waitFor(() =>
      expect(steps()).toEqual(['저장12월 23일', '지원 완료12월 30일', '면접 진행현재 단계', '4오퍼다음 단계']),
    )

    // The company answered, so the day is kept until the change is undone.
    expect(db.jobs[0].firstResponseDate).toBe(day(0))

    await user.click(screen.getByRole('button', { name: '실행 취소' }))
    await screen.findByRole('button', { name: '면접 진행으로 변경' })
    expect(db.jobs[0].firstResponseDate).toBeNull()
    await user.click(screen.getByRole('button', { name: '실행 취소' }))
    await screen.findByRole('button', { name: '지원 완료로 변경' })
    expect(db.jobs[0]).toMatchObject({ appliedStatus: 'SAVED', appliedDate: null, firstResponseDate: null })
    expect(screen.queryByRole('button', { name: '실행 취소' })).not.toBeInTheDocument()
  })

  it('shows only the steps an ended job reached, and restores its status', async () => {
    const job = addJob({ appliedStatus: 'INTERVIEWING', appliedDate: day(-14), firstResponseDate: day(-10) })
    addInterview(job, dateTime(-7))
    const user = renderApp(`/jobs/${job.id}`)

    await waitFor(() => expect(steps()).toContain('면접 진행12월 23일부터'))
    await user.click(pipeline().getByRole('button', { name: '불합격' }))
    await user.click(await screen.findByRole('button', { name: '상태 되돌리기' }))
    await screen.findByRole('button', { name: '오퍼로 변경' })

    expect(requestsTo('PUT', `/api/jobs/${job.id}/status`).map(({ body }) => body)).toEqual([
      { appliedStatus: 'REJECTED', appliedDate: day(-14), firstResponseDate: day(-10) },
      { appliedStatus: 'INTERVIEWING', appliedDate: day(-14), firstResponseDate: day(-10) },
    ])
  })

  it.each([
    ['APPLIED', day(-3), ['저장12월 23일', '지원 완료12월 27일', '지원 취소지원 종료']],
    ['SAVED', null, ['저장12월 23일', '지원 취소지원 종료']],
  ] as const)('restores a withdrawn job without interviews to %s', async (status, appliedDate, expected) => {
    const job = addJob({ appliedStatus: 'WITHDRAWN', appliedDate })
    const user = renderApp(`/jobs/${job.id}`)

    await screen.findByText('아직 등록한 면접이 없습니다.')
    expect(steps()).toEqual(expected)
    await user.click(pipeline().getByRole('button', { name: '상태 되돌리기' }))

    await waitFor(() => expect(db.jobs[0].appliedStatus).toBe(status))
  })

  it('shows the reason when a change fails, and changes nothing', async () => {
    const job = addJob()
    server.use(http.put('/api/jobs/:id/status', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '지원 완료로 변경' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '상태를 바꾸지 못했습니다도담페이 백엔드 개발자 공고는 아직 저장 상태입니다. 서버에서 오류가 발생했습니다.',
    )
    expect(screen.queryByRole('button', { name: '실행 취소' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '지원 완료로 변경' })).toBeInTheDocument()
  })

  it('archives a job and restores it', async () => {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '보관' }))
    expect(await screen.findByText('보관된 공고입니다.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '이 공고 보관하기' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: '보관 해제' }))
    expect(await screen.findByRole('button', { name: '보관' })).toBeInTheDocument()
    expect(db.jobs[0].archivedAt).toBeNull()
  })
})

describe('interviews', () => {
  it('numbers them from the oldest and says when each one is', async () => {
    const job = addJob()
    addInterview(job, dateTime(-8, '10:00'), '전화 면접', '30분 통화')
    // Started an hour ago, at 09:00.
    addInterview(job, dateTime(0, '09:00'), '사전 과제')
    addInterview(job, dateTime(1), '기술 면접')
    addInterview(job, dateTime(5))
    renderApp(`/jobs/${job.id}`)

    await screen.findByText('기술 면접')
    expect(shownRecords('면접')).toEqual([
      '01전화 면접12월 22일 (화) 10:008일 전 - 완료30분 통화',
      '02사전 과제12월 30일 (수) 09:00오늘 - 완료',
      '03기술 면접12월 31일 (목) 14:001일 4시간 남음 - 예정',
      '04면접1월 4일 (월) 14:005일 4시간 남음 - 예정',
    ])
  })

  it('adds an interview', async () => {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '면접 추가' }))
    const dialog = within(await screen.findByRole('dialog', { name: '면접 추가' }))
    expect(dialog.getByText('도담페이 · 백엔드 개발자')).toBeInTheDocument()
    await selectDate(user, dialog.getByLabelText(/^날짜/), day(5))
    fireEvent.change(dialog.getByLabelText(/^시간/), { target: { value: '16:30' } })
    await selectOption(user, dialog.getByLabelText('면접 유형'), '최종 면접')
    await user.type(dialog.getByLabelText('요약'), ' 임원 두 명 ')
    await user.click(dialog.getByRole('button', { name: '추가' }))

    expect(await screen.findByText('1월 4일 (월) 16:30')).toBeInTheDocument()
    await dialogsClosed()
    expect(requestsTo('POST', '/api/interviews')[0].body).toEqual({
      jobId: job.id,
      interviewAt: `${day(5)}T16:30`,
      type: '최종 면접',
      summary: '임원 두 명',
    })
    await waitFor(() => expect(screen.getByRole('button', { name: '면접 추가' })).toHaveFocus())
  })

  it("shows the server's message under the date and time", async () => {
    const job = addJob()
    server.use(
      http.post('/api/interviews', () => problem(400, '입력값을 확인해 주세요.', { interviewAt: '면접 일시를 입력해 주세요.' })),
    )
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '면접 추가' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: '추가' }))

    expect(await dialog.findByText('면접 일시를 입력해 주세요.')).toBeInTheDocument()
    expect(dialog.getByLabelText(/^날짜/)).toHaveAttribute('aria-invalid', 'true')
    expect(dialog.getByLabelText(/^시간/)).toHaveAccessibleDescription('면접 일시를 입력해 주세요.')
  })

  it('keeps a type that is not in the list when editing', async () => {
    const job = addJob()
    const interview = addInterview(job, dateTime(1), '커피챗')
    const user = renderApp(`/jobs/${job.id}`)

    const dialog = await chooseFromMenu(user, '12월 31일 면접 메뉴', '수정')
    expect(dialog.getByLabelText('면접 유형')).toHaveTextContent('커피챗')
    await selectDate(user, dialog.getByLabelText(/^날짜/), day(2))
    await user.click(dialog.getByRole('button', { name: '저장' }))

    await dialogsClosed()
    expect(await screen.findByText('1월 1일 (금) 14:00')).toBeInTheDocument()
    expect(requestsTo('PUT', `/api/interviews/${interview.id}`)[0].body).toEqual({
      interviewAt: `${day(2)}T14:00`,
      type: '커피챗',
      summary: null,
    })
    await waitFor(() => expect(screen.getByRole('button', { name: '1월 1일 면접 메뉴' })).toHaveFocus())
  })

  it('deletes only after confirming, and can try again after an error', async () => {
    const job = addJob()
    addInterview(job, dateTime(1), '기술 면접')
    const user = renderApp(`/jobs/${job.id}`)

    let dialog = await chooseFromMenu(user, '12월 31일 면접 메뉴', '삭제')
    await user.click(dialog.getByRole('button', { name: '취소' }))
    await dialogsClosed()
    expect(db.interviews).toHaveLength(1)

    server.use(http.delete('/api/interviews/:id', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    dialog = await chooseFromMenu(user, '12월 31일 면접 메뉴', '삭제')
    await user.click(dialog.getByRole('button', { name: '삭제' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')

    await user.click(dialog.getByRole('button', { name: '삭제' }))
    expect(await screen.findByText('아직 등록한 면접이 없습니다.')).toBeInTheDocument()
    await dialogsClosed()
    await waitFor(() => expect(screen.getByRole('button', { name: '면접 추가' })).toHaveFocus())
  })
})

describe('notes', () => {
  it('adds and edits a note, keeping its line breaks', async () => {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '메모 추가' }))
    let dialog = within(await screen.findByRole('dialog', { name: '메모 추가' }))
    await user.type(dialog.getByLabelText(/^메모/), '첫 줄{Enter}둘째 줄')
    await user.click(dialog.getByRole('button', { name: '추가' }))
    await waitFor(() => expect(shownRecords('메모')).toEqual(['12월 30일 (수) 10:00 - 오늘첫 줄\n둘째 줄']))
    await dialogsClosed()

    dialog = await chooseFromMenu(user, '12월 30일 메모 메뉴', '수정')
    expect(dialog.getByLabelText(/^메모/)).toHaveValue('첫 줄\n둘째 줄')
    await user.type(dialog.getByLabelText(/^메모/), '!')
    await user.click(dialog.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(shownRecords('메모')).toEqual(['12월 30일 (수) 10:00 - 오늘첫 줄\n둘째 줄!']))
  })

  it('treats a note that is already gone as deleted', async () => {
    const job = addJob()
    addNote(job, '다른 탭에서 지운 메모', timestamp(-2))
    const user = renderApp(`/jobs/${job.id}`)

    const dialog = await chooseFromMenu(user, '12월 28일 메모 메뉴', '삭제')
    db.notes = []
    await user.click(dialog.getByRole('button', { name: '삭제' }))

    expect(await screen.findByText('아직 등록한 메모가 없습니다.')).toBeInTheDocument()
    await dialogsClosed()
  })
})
