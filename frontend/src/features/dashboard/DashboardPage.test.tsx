import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addJob, problem, server } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'
import { day } from '@/test/time'

describe('DashboardPage', () => {
  it('shows the counts and the jobs due soon', async () => {
    addJob({ jobTitle: '오늘 마감', deadline: day(0), source: 'LinkedIn', workType: 'ON_SITE' })
    addJob({ jobTitle: '사흘 뒤 마감', deadline: day(3) })
    addJob({ appliedStatus: 'REJECTED', appliedDate: day(-5) })
    renderApp('/')

    const summary = await screen.findByRole('region', { name: '지원 요약' })
    expect(summary).toHaveTextContent('총 지원1면접 진행0오퍼0불합격1마감 임박2')

    const [, today, later] = screen.getAllByRole('row')
    expect(today).toHaveTextContent('오늘 마감도담페이LinkedIn사무실 출근12월 30일 (수)오늘')
    expect(later).toHaveTextContent('사흘 뒤 마감도담페이1월 2일 (토)D-3')
  })

  it('invites to add the first job when there are none', async () => {
    renderApp('/')

    expect(await screen.findByRole('link', { name: '첫 공고 추가' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '공고 추가' })).not.toBeInTheDocument()
  })

  it('is not empty when jobs exist but every count is 0', async () => {
    addJob()
    renderApp('/')

    expect(await screen.findByText('7일 안에 마감되는 공고가 없습니다.')).toBeInTheDocument()
    expect(screen.queryByText('아직 등록한 공고가 없습니다')).not.toBeInTheDocument()
  })

  it('shows the reason for a failure and loads again on retry', async () => {
    addJob()
    server.use(http.get('/api/dashboard', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const user = renderApp('/')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('서버에서 오류가 발생했습니다.')
    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))

    expect(await screen.findByRole('region', { name: '지원 요약' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
