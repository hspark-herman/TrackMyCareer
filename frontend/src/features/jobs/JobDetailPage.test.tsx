import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addInterview, addJob, addNote, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { day, timestamp } from '@/test/time'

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

const shownRecords = () => screen.queryAllByRole('listitem').map((item) => item.textContent)

describe('JobDetailPage', () => {
  it('shows the job with only the facts that are filled in', async () => {
    const job = addJob({
      company: addCompany('도담페이', '핀테크 회사'),
      jobUrl: 'https://example.com/jobs/1',
      jobDescription: '첫 줄\n둘째 줄',
      deadline: day(3),
      workType: 'HYBRID',
    })
    renderApp(`/jobs/${job.id}`)

    expect(await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })).toBeInTheDocument()
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['마감일', '근무 형태'])
    expect(screen.getByText('2027년 1월 2일')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'example.com/jobs/1' })).toHaveAttribute('href', 'https://example.com/jobs/1')
    expect(screen.getByText(/첫 줄/).textContent).toBe('첫 줄\n둘째 줄')
    expect(screen.getByText('저장한 자기소개서가 없습니다.')).toBeInTheDocument()
    expect(screen.getByText('핀테크 회사')).toBeInTheDocument()
    expect(await screen.findByText('아직 등록한 면접이 없습니다.')).toBeInTheDocument()
    expect(await screen.findByText('아직 등록한 메모가 없습니다.')).toBeInTheDocument()
  })

  it('says why a job cannot be shown', async () => {
    renderApp('/jobs/999')

    expect(await screen.findByText('공고(id: 999)를 찾을 수 없습니다.')).toBeInTheDocument()
  })

  it('says what goes with a deleted job, then returns to the list', async () => {
    const job = addJob()
    addInterview(job, day(1))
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

describe('interviews', () => {
  it('lists the latest first and shows the time left', async () => {
    const job = addJob()
    addInterview(job, day(-8), '전화 면접')
    addInterview(job, day(1), '기술 면접')
    addInterview(job, day(5))
    renderApp(`/jobs/${job.id}`)

    await screen.findByText('기술 면접')
    expect(shownRecords()).toEqual(['1월 4일면접 D-5', '12월 31일기술 면접 내일', '12월 22일전화 면접'])
  })

  it('adds an interview', async () => {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '면접 추가' }))
    const dialog = within(await screen.findByRole('dialog', { name: '면접 추가' }))
    expect(dialog.getByText('도담페이 · 백엔드 개발자')).toBeInTheDocument()
    await selectDate(user, dialog.getByLabelText(/^날짜/), day(5))
    await selectOption(user, dialog.getByLabelText('면접 유형'), '최종 면접')
    await user.click(dialog.getByRole('button', { name: '추가' }))

    expect(await screen.findByText('최종 면접')).toBeInTheDocument()
    await dialogsClosed()
    expect(requestsTo('POST', '/api/interviews')[0].body).toEqual({ jobId: job.id, date: day(5), type: '최종 면접' })
    await waitFor(() => expect(screen.getByRole('button', { name: '면접 추가' })).toHaveFocus())
  })

  it("shows the server's message under the date", async () => {
    const job = addJob()
    server.use(
      http.post('/api/interviews', () => problem(400, '입력값을 확인해 주세요.', { date: '면접 날짜를 입력해 주세요.' })),
    )
    const user = renderApp(`/jobs/${job.id}`)

    await user.click(await screen.findByRole('button', { name: '면접 추가' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: '추가' }))

    expect(await dialog.findByText('면접 날짜를 입력해 주세요.')).toBeInTheDocument()
  })

  it('keeps a type that is not in the list when editing', async () => {
    const job = addJob()
    const interview = addInterview(job, day(1), '커피챗')
    const user = renderApp(`/jobs/${job.id}`)

    const dialog = await chooseFromMenu(user, '12월 31일 면접 메뉴', '수정')
    expect(dialog.getByLabelText('면접 유형')).toHaveTextContent('커피챗')
    await selectDate(user, dialog.getByLabelText(/^날짜/), day(2))
    await user.click(dialog.getByRole('button', { name: '저장' }))

    await dialogsClosed()
    expect(await screen.findByText('1월 1일')).toBeInTheDocument()
    expect(requestsTo('PUT', `/api/interviews/${interview.id}`)[0].body).toEqual({ date: day(2), type: '커피챗' })
    await waitFor(() => expect(screen.getByRole('button', { name: '1월 1일 면접 메뉴' })).toHaveFocus())
  })

  it('deletes only after confirming, and can try again after an error', async () => {
    const job = addJob()
    addInterview(job, day(1), '기술 면접')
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
    await waitFor(() => expect(shownRecords()).toEqual(['12월 30일첫 줄\n둘째 줄']))
    await dialogsClosed()

    dialog = await chooseFromMenu(user, '12월 30일 메모 메뉴', '수정')
    expect(dialog.getByLabelText(/^메모/)).toHaveValue('첫 줄\n둘째 줄')
    await user.type(dialog.getByLabelText(/^메모/), '!')
    await user.click(dialog.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(shownRecords()).toEqual(['12월 30일첫 줄\n둘째 줄!']))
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
