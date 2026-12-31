import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addDraft, addInterview, addJob, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { dateTime, day, timestamp } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const link = (name: string) => screen.getByRole('link', { name })

describe('saving a new interview as a draft', () => {
  it('saves while typing, and keeps the job in the address', async () => {
    const job = addJob()
    const user = renderApp(`/interviews/new?jobId=${job.id}`)
    await user.type(await screen.findByLabelText(/^제목/), '기술 면접')
    await user.type(field(/^면접관/), '김서연{Enter}')

    expect(await screen.findByText('자동 저장됨 · 방금 전', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(db.drafts).toMatchObject([
      {
        kind: 'INTERVIEW',
        content: { jobId: String(job.id), title: '기술 면접', interviewers: [{ name: '김서연', role: '' }] },
      },
    ])
    await waitFor(() => expect(currentUrl()).toBe(`/interviews/new?jobId=${job.id}&draft=${db.drafts[0].id}`))
    await user.click(link('취소'))
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/${job.id}?tab=interviews`))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('goes on with a draft, and removes it when the interview is saved', async () => {
    const job = addJob()
    const draft = addDraft('INTERVIEW', {
      jobId: String(job.id),
      type: 'TECHNICAL',
      title: '기술 면접',
      interviewers: [{ name: '김서연', role: '팀장' }],
    })
    const user = renderApp(`/interviews/new?draft=${draft.id}`)
    expect(await screen.findByLabelText(/^제목/)).toHaveValue('기술 면접')
    expect(button('김서연 빼기')).toBeInTheDocument()
    await waitFor(() => expect(field(/^공고 \*/)).toHaveTextContent('도담페이 · 백엔드 개발자'))
    await selectDate(user, field(/^날짜/), day(9))
    fireEvent.change(field(/^시작 시간/), { target: { value: '16:30' } })
    await user.click(button('면접 일정 저장'))

    expect(await screen.findByRole('heading', { name: '1월 8일 (금)' })).toBeInTheDocument()
    expect(requestsTo('POST', '/api/interviews')[0].query.get('draftId')).toBe(String(draft.id))
    expect(db.drafts).toEqual([])
    expect(screen.queryByRole('region', { name: '작성 중인 면접' })).not.toBeInTheDocument()
  })

  it('asks for a job again when that of the draft was deleted', async () => {
    const draft = addDraft('INTERVIEW', { jobId: '77', title: '기술 면접' })
    let sent: unknown
    server.use(
      http.post('/api/interviews', async ({ request }) => {
        sent = await request.json()
        return problem(400, '입력값을 확인해 주세요.', { jobId: '공고를 선택해 주세요.' })
      }),
    )
    const user = renderApp(`/interviews/new?draft=${draft.id}`)
    await screen.findByLabelText(/^제목/)
    await waitFor(() => expect(field(/^공고 \*/)).toHaveTextContent('공고 선택'))
    await user.click(button('면접 일정 저장'))

    await waitFor(() => expect(field(/^공고 \*/)).toHaveAccessibleDescription('공고를 선택해 주세요.'))
    expect(sent).toMatchObject({ jobId: null })
  })

  it('says when there is no such draft', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버 개발자' })
    renderApp(`/interviews/new?draft=${draft.id}`)
    expect(await screen.findByRole('heading', { name: '작성 중인 면접을 찾을 수 없습니다' })).toBeInTheDocument()
  })

  it('has no drafts when editing', async () => {
    const interview = addInterview(addJob(), dateTime(1), { title: '기술 면접' })
    renderApp(`/interviews/${interview.id}/edit`)
    await screen.findByLabelText(/^제목/)
    expect(screen.queryByRole('button', { name: '임시 저장' })).not.toBeInTheDocument()
  })
})

describe('the drafts on the Interviews page', () => {
  const region = () => screen.findByRole('region', { name: '작성 중인 면접' })
  const rows = async () => within(await region()).getAllByRole('listitem').map((row) => row.textContent)
  const filled = (jobId: number) => ({ jobId: String(jobId), type: 'TECHNICAL', title: '실무 면접', date: day(8), time: '14:00' })

  function addDrafts() {
    const job = addJob()
    const other = addJob({ jobTitle: '서버 개발자', company: addCompany('새롬모빌리티') })
    addInterview(job, dateTime(1), { title: '1차 면접' })
    addInterview(job, dateTime(-3), { title: '지난 전화 면접' })
    addDraft('INTERVIEW', filled(other.id), timestamp(-1))
    addDraft(
      'INTERVIEW',
      { ...filled(job.id), title: '임원 면접', date: day(15), time: '' },
      new Date(2026, 11, 30, 9, 40).toISOString(),
    )
    addDraft('JOB', { jobTitle: '공고 초안' })
  }

  it('shows them above the planned interviews, with what is missing', async () => {
    addDrafts()
    const user = renderApp('/interviews')

    expect(await region()).toHaveTextContent('작성 중 2개일정을 저장하기 전에는 예정 면접에 포함되지 않습니다')
    expect(await rows()).toEqual([
      '미정1월 14일백임원 면접시작 시간 필요도담페이 - 백엔드 개발자 · 20분 전 저장이어서 작성삭제',
      '14:001월 7일서실무 면접필수 항목 입력 완료새롬모빌리티 - 서버 개발자 · 어제 09:00 저장이어서 작성삭제',
    ])
    // They are not interviews.
    expect(button(/^예정 1$/)).toBeInTheDocument()
    expect(screen.getByText('예정 1건 · 지금까지 완료 1건')).toBeInTheDocument()

    await user.click(link('실무 면접 이어서 작성'))
    expect(await screen.findByLabelText(/^제목/)).toHaveValue('실무 면접')
  })

  it('shows them with all interviews, but not with the past ones or in the calendar', async () => {
    addDrafts()
    const user = renderApp('/interviews?filter=all')
    await region()
    await user.click(button(/^지난 면접/))
    await waitFor(() => expect(screen.queryByRole('region', { name: '작성 중인 면접' })).not.toBeInTheDocument())
    await user.click(button(/^예정/))
    await region()
    await user.click(button('캘린더'))
    await waitFor(() => expect(screen.queryByRole('region', { name: '작성 중인 면접' })).not.toBeInTheDocument())
  })

  it('names everything that is missing, and the zone of a time that is not local', async () => {
    addDraft('INTERVIEW', { jobId: '77', time: '09:00', timeZone: 'Europe/London' })
    renderApp('/interviews')
    expect(await rows()).toEqual([
      '09:00날짜 미정제목 없음공고, 유형, 제목, 날짜 필요공고 미정 · 런던 시간 · 오늘 09:00 저장이어서 작성삭제',
    ])
  })

  it('searches the title, the company, and the job', async () => {
    addDrafts()
    renderApp('/interviews?search=새롬')
    expect(await rows()).toHaveLength(1)
    // No interview matches, but there is something to show.
    expect(screen.queryByRole('heading', { name: /맞는 면접이 없습니다/ })).not.toBeInTheDocument()
  })

  it('deletes without asking and undoes it, even for the only entry of the page', async () => {
    const job = addJob()
    addDraft('INTERVIEW', filled(job.id), timestamp(-1))
    const user = renderApp('/interviews')
    await region()
    await user.click(button('실무 면접 삭제'))

    expect(await screen.findByText('작성 중인 면접을 삭제했습니다.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '아직 등록한 면접이 없습니다' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    await user.click(button('실행 취소'))
    expect((await rows())[0]).toContain('어제 09:00 저장')
    expect(screen.queryByText('작성 중인 면접을 삭제했습니다.')).not.toBeInTheDocument()
  })

  it('says why a draft could not be deleted', async () => {
    addDrafts()
    server.use(http.delete('/api/drafts/:id', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/interviews')
    await region()
    await user.click(button('실무 면접 삭제'))
    expect(await screen.findByRole('alert')).toHaveTextContent('작성 중인 면접을 삭제하지 못했습니다')
  })

  it('loads again after a failure', async () => {
    addDrafts()
    server.use(http.get('/api/drafts', () => HttpResponse.error(), { once: true }))
    const user = renderApp('/interviews')
    await user.click(await screen.findByRole('button', { name: '다시 시도' }))
    expect(await rows()).toHaveLength(2)
  })
})
