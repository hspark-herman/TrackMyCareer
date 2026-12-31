import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addJob, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { dateTime, day } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const save = () => screen.getByRole('button', { name: '저장' })

describe('adding a job', () => {
  it('saves what was filled in, sends null for the rest, and opens the job', async () => {
    const company = addCompany('도담페이')
    const user = renderApp('/jobs/new')

    await user.type(field(/^공고 제목/), '백엔드 개발자')
    await selectOption(user, field(/^회사/), '도담페이')
    await selectOption(user, field(/^상태/), '지원 완료')
    await selectDate(user, field('마감일'), day(3))
    await user.type(field('업무 분야'), '결제·정산')
    await user.type(field('연봉 최소'), '55000000')
    expect(field('연봉 최소')).toHaveValue('55,000,000')
    await selectOption(user, field('근무 형태'), '원격')
    await user.type(field('출처'), '   ')
    await user.type(field('공고 내용'), '첫 줄{Enter}둘째 줄')
    await user.click(save())

    expect(await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })).toBeInTheDocument()
    expect(currentUrl()).toMatch(/^\/jobs\/\d+$/)
    expect(requestsTo('POST', '/api/jobs').map((request) => request.body)).toEqual([
      {
        companyId: company.id,
        jobTitle: '백엔드 개발자',
        team: '결제·정산',
        jobDescription: '첫 줄\n둘째 줄',
        jobUrl: null,
        appliedStatus: 'APPLIED',
        appliedDate: null,
        deadline: `${day(3)}T23:59`,
        coverLetter: null,
        resumeVersion: null,
        source: null,
        location: null,
        workType: 'REMOTE',
        salaryCurrency: 'KRW',
        salaryMin: 55_000_000,
        salaryMax: null,
      },
    ])
  })

  it("shows the server's message under each field and focuses the first", async () => {
    server.use(
      http.post('/api/jobs', () =>
        problem(400, '입력값을 확인해 주세요.', {
          companyId: '회사를 선택해 주세요.',
          jobTitle: '공고 제목을 입력해 주세요.',
        }),
      ),
    )
    const user = renderApp('/jobs/new')

    await user.click(save())

    await waitFor(() => expect(field(/^공고 제목/)).toHaveAccessibleDescription('공고 제목을 입력해 주세요.'))
    expect(field(/^회사/)).toHaveAccessibleDescription('회사를 선택해 주세요.')
    expect(field(/^공고 제목/)).toHaveFocus()

    await user.type(field(/^공고 제목/), 'a')
    expect(field(/^공고 제목/)).toBeValid()
    expect(field(/^회사/)).toBeInvalid()
  })

  it('keeps the input when saving fails', async () => {
    server.use(http.post('/api/jobs', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/jobs/new')

    await user.type(field(/^공고 제목/), '백엔드 개발자')
    await user.click(save())

    expect(await screen.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')
    expect(field(/^공고 제목/)).toHaveValue('백엔드 개발자')
    expect(save()).toBeEnabled()
  })

  it('warns about a saved URL without blocking the save', async () => {
    const existing = addJob({ jobUrl: 'https://example.com/jobs/1' })
    const user = renderApp('/jobs/new')

    await user.type(field('공고 URL'), 'https://example.com/jobs/1')

    const link = await screen.findByRole('link', { name: '기존 공고 보기' })
    expect(link).toHaveAttribute('href', `/jobs/${existing.id}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(save()).toBeEnabled()

    await user.type(field('공고 URL'), '2')
    expect(screen.queryByText(/이미 등록된 URL입니다/)).not.toBeInTheDocument()
  })
})

describe('adding a company from the job form', () => {
  async function openDialog(user: ReturnType<typeof renderApp>) {
    await user.click(screen.getByRole('button', { name: '새 회사 추가' }))
    return within(await screen.findByRole('dialog', { name: '새 회사 추가' }))
  }

  it('selects the new company and keeps the job form', async () => {
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '백엔드 개발자')

    const dialog = await openDialog(user)
    await user.type(dialog.getByLabelText(/^회사 이름/), '새회사{Enter}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(field(/^회사/)).toHaveTextContent('새회사')
    expect(field(/^공고 제목/)).toHaveValue('백엔드 개발자')
    // The dialog is inside the job form, whose submit must not run.
    expect(requestsTo('POST', '/api/jobs')).toEqual([])
  })

  it('does not add a name that is in the list, whatever its case', async () => {
    addCompany('Acme')
    const user = renderApp('/jobs/new')
    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('회사 선택'))

    const dialog = await openDialog(user)
    await user.type(dialog.getByLabelText(/^회사 이름/), ' ACME ')

    expect(dialog.getByLabelText(/^회사 이름/)).toHaveAccessibleDescription(/이미 등록된 회사입니다/)
    expect(dialog.getByRole('button', { name: '추가' })).toBeDisabled()
  })

  it('reloads the list when only the server knows the name', async () => {
    const user = renderApp('/jobs/new')
    const dialog = await openDialog(user)
    server.use(
      http.post('/api/companies', () => {
        addCompany('다른 탭에서 추가')
        return problem(409, '같은 이름의 회사가 이미 있습니다.')
      }),
    )

    await user.type(dialog.getByLabelText(/^회사 이름/), '다른 탭에서 추가{Enter}')

    expect(await dialog.findByText(/이미 등록된 회사입니다/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: '취소' }))
    await selectOption(user, field(/^회사/), '다른 탭에서 추가')
    expect(field(/^회사/)).toHaveTextContent('다른 탭에서 추가')
  })
})

describe('editing a job', () => {
  it('starts with the saved values and keeps the ones that were not changed', async () => {
    const job = addJob({
      jobUrl: 'https://example.com/jobs/1',
      jobDescription: '첫 줄\n둘째 줄',
      appliedStatus: 'INTERVIEWING',
      appliedDate: day(-5),
      workType: 'HYBRID',
      deadline: dateTime(3, '18:00'),
      team: '결제',
      salaryCurrency: 'USD',
      salaryMin: 100_000,
      salaryMax: 120_000,
    })
    const user = renderApp(`/jobs/${job.id}/edit`)

    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('도담페이'))
    expect(field(/^상태/)).toHaveTextContent('면접 진행')
    await waitFor(() => expect(requestsTo('GET', '/api/jobs/duplicates')).toHaveLength(1))

    await user.clear(field(/^공고 제목/))
    await user.type(field(/^공고 제목/), '시니어 개발자')
    // Its own URL is not a duplicate.
    expect(screen.queryByText(/이미 등록된 URL입니다/)).not.toBeInTheDocument()
    await user.click(save())

    expect(await screen.findByRole('heading', { level: 1, name: '시니어 개발자' })).toBeInTheDocument()
    expect(currentUrl()).toBe(`/jobs/${job.id}`)
    expect(requestsTo('PUT', `/api/jobs/${job.id}`)[0].body).toMatchObject({
      companyId: job.company.id,
      jobTitle: '시니어 개발자',
      jobUrl: 'https://example.com/jobs/1',
      jobDescription: '첫 줄\n둘째 줄',
      appliedStatus: 'INTERVIEWING',
      appliedDate: day(-5),
      workType: 'HYBRID',
      deadline: dateTime(3, '18:00').slice(0, 16),
      team: '결제',
      salaryCurrency: 'USD',
      salaryMin: 100_000,
      salaryMax: 120_000,
    })
  })

  it('changes the time of the deadline, and shows a salary saved as text', async () => {
    const job = addJob({ deadline: dateTime(3, '23:59'), salaryRange: '회사 내규에 따름' })
    const user = renderApp(`/jobs/${job.id}/edit`)

    expect(await screen.findByText(/이전에 입력한 연봉: 회사 내규에 따름/)).toBeInTheDocument()
    await user.clear(field('마감 시간'))
    await user.type(field('마감 시간'), '10:30')
    await user.click(save())

    await screen.findByRole('heading', { level: 1 })
    expect(requestsTo('PUT', `/api/jobs/${job.id}`)[0].body).toMatchObject({ deadline: `${day(3)}T10:30`, salaryCurrency: null })
  })

  it('shows the saved dates, and sends null for one that was cleared', async () => {
    const job = addJob({ deadline: dateTime(-1), appliedDate: day(-5) })
    const user = renderApp(`/jobs/${job.id}/edit`)

    const deadline = await screen.findByRole('button', { name: '마감일 2026년 12월 29일' })
    expect(field('지원일')).toHaveTextContent('2026년 12월 25일')

    await user.click(deadline)
    await user.click(await screen.findByRole('button', { name: '날짜 지우기' }))
    expect(field('마감일')).toHaveTextContent('날짜 선택')
    await user.click(save())

    await screen.findByRole('heading', { level: 1 })
    expect(requestsTo('PUT', `/api/jobs/${job.id}`)[0].body).toMatchObject({ deadline: null, appliedDate: day(-5) })
  })

  it('keeps a date that is picked again', async () => {
    const job = addJob({ deadline: dateTime(2) })
    const user = renderApp(`/jobs/${job.id}/edit`)

    await selectDate(user, await screen.findByLabelText('마감일'), day(2))

    expect(field('마감일')).toHaveTextContent('2027년 1월 1일')
  })

  it('jumps to another year and month in the calendar', async () => {
    const job = addJob({ appliedDate: '2014-05-07' })
    const user = renderApp(`/jobs/${job.id}/edit`)

    await user.click(await screen.findByLabelText('지원일'))
    // The saved year is a choice, even though it is long ago.
    expect(await screen.findByRole('combobox', { name: '연도 선택' })).toHaveTextContent('2014년')
    await selectOption(user, screen.getByRole('combobox', { name: '연도 선택' }), '2027년')
    await selectOption(user, screen.getByRole('combobox', { name: '월 선택' }), '2월')
    await user.click(screen.getByRole('button', { name: /^2027년 2월 10일/ }))

    expect(field('지원일')).toHaveTextContent('2027년 2월 10일')
  })
})
