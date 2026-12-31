import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { addInterview, addJob, problem, server } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { dateTime, day, timestamp } from '@/test/time'

const rowsOf = (list: string) =>
  within(screen.getByRole('region', { name: list }))
    .getAllByRole('listitem')
    // The page buttons are list items too.
    .filter((item) => within(item).queryByRole('link'))
    .map((item) => item.textContent)

describe('DashboardPage', () => {
  it('shows the counts and the jobs due soon', async () => {
    addJob({ jobTitle: '오늘 마감', deadline: dateTime(0, '23:59'), source: 'LinkedIn', workType: 'ON_SITE' })
    addJob({ jobTitle: '사흘 뒤 마감', deadline: dateTime(3, '18:00') })
    addJob({ appliedStatus: 'REJECTED', appliedDate: day(-5) })
    renderApp('/')

    const summary = await screen.findByRole('region', { name: '지원 요약' })
    expect(summary).toHaveTextContent(
      '총 지원1지원일이 있는 공고면접 진행0현재 상태 기준오퍼0현재 상태 기준불합격1현재 상태 기준마감 임박27일 안에 마감',
    )

    expect(rowsOf('마감 임박 공고')).toEqual([
      '오오늘 마감도담페이저장오늘12월 30일 (수)',
      '사사흘 뒤 마감도담페이저장D-31월 2일 (토) 18:00',
    ])
  })

  it('sorts the jobs due soon and shows 5 at a time', async () => {
    ;['바', '가', '마', '나', '라', '다'].forEach((title, index) => addJob({ jobTitle: title, deadline: dateTime(index + 1) }))
    const user = renderApp('/')

    const deadlines = within(await screen.findByRole('region', { name: '마감 임박 공고' }))
    expect(rowsOf('마감 임박 공고')).toHaveLength(5)
    await user.click(deadlines.getByRole('button', { name: '2페이지' }))
    expect(deadlines.getByText('6건 중 6–6')).toBeInTheDocument()

    await selectOption(user, screen.getByRole('combobox', { name: '정렬 기준' }), '공고 제목순')
    expect(screen.getByRole('combobox', { name: '정렬 기준' })).toHaveFocus()
    expect(rowsOf('마감 임박 공고').map((text) => text?.[0])).toEqual(['가', '나', '다', '라', '마'])
  })

  it('lists the interviews that have not started, nearest first', async () => {
    const job = addJob({ jobDescription: '결제 시스템을 만듭니다.' })
    addInterview(job, dateTime(7, '10:30'))
    addInterview(job, dateTime(1, '14:05'))
    addInterview(job, dateTime(0, '09:59'))
    const archived = addJob({ jobTitle: '보관한 공고', archivedAt: timestamp(-1) })
    addInterview(archived, dateTime(1))
    renderApp('/')

    const interviews = within(await screen.findByRole('region', { name: '예정된 면접' }))
    expect(interviews.getByRole('link', { name: '전체 보기' })).toHaveAttribute('href', '/interviews')
    expect(rowsOf('예정된 면접')).toEqual([
      '백결제 시스템을 만듭니다. - 도담페이백엔드 개발자1일 4시간 5분 남음내일12월 31일 (목) 14:05',
      '백결제 시스템을 만듭니다. - 도담페이백엔드 개발자7일 30분 남음1월 6일1월 6일 (수) 10:30',
    ])
  })

  it('opens the form for a new job with the pasted URL', async () => {
    addJob()
    const user = renderApp('/')

    await user.type(await screen.findByLabelText(/^공고 URL/), 'https://example.com/jobs/9?a=1&b=2')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: '신규 공고' }))

    expect(await screen.findByRole('heading', { level: 1, name: '신규 공고' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^공고 URL/)).toHaveValue('https://example.com/jobs/9?a=1&b=2')
  })

  it('invites to add the first job when there are none', async () => {
    renderApp('/')

    expect(await screen.findByRole('link', { name: '첫 공고 추가' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '마감 임박 공고' })).not.toBeInTheDocument()
  })

  it('is not empty when jobs exist but every count is 0', async () => {
    addJob()
    renderApp('/')

    expect(await screen.findByRole('heading', { name: '급한 마감이 없습니다' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '저장한 공고 보기' })).toHaveAttribute('href', '/jobs?status=SAVED')
    expect(screen.getByRole('heading', { name: '예정된 면접이 없습니다' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '면접 일정 추가' })).toHaveAttribute('href', '/interviews/new')
    expect(screen.queryByText('아직 등록한 공고가 없습니다')).not.toBeInTheDocument()
  })

  it('shows the reason for a failure and loads again on retry', async () => {
    addJob()
    server.use(http.get('/api/dashboard', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const user = renderApp('/')

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { level: 1, name: '데이터를 불러오지 못했습니다' })).toBeInTheDocument()
    expect(alert).toHaveTextContent('서버에서 오류가 발생했습니다. 저장해 둔 데이터는 그대로 있습니다.')
    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))

    expect(await screen.findByRole('region', { name: '지원 요약' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['there is no answer', () => HttpResponse.error()],
    // The dev server answers with this when the backend is not running.
    ['only the proxy answers', () => new HttpResponse(null, { status: 500 })],
  ])('says that the server cannot be reached when %s', async (_, answer) => {
    server.use(http.get('/api/dashboard', answer))
    renderApp('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('서버에 연결할 수 없습니다. 서버가 실행 중인지 확인한 뒤')
  })

  it('shows placeholders only when loading takes a while', async () => {
    addJob()
    server.use(http.get('/api/dashboard', async () => void (await delay(800))))
    renderApp('/')

    await delay(150)
    expect(screen.getByRole('heading', { level: 1, name: '대시보드' })).toBeInTheDocument()
    expect(screen.queryByText('불러오는 중입니다')).not.toBeInTheDocument()

    expect(await screen.findByText('불러오는 중입니다')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '지원 요약' })).toHaveTextContent('총 지원지원일이 있는 공고')

    await waitFor(() => expect(screen.queryByText('불러오는 중입니다')).not.toBeInTheDocument())
    expect(screen.getByRole('region', { name: '지원 요약' })).toHaveTextContent('총 지원0지원일이 있는 공고')
  })
})
