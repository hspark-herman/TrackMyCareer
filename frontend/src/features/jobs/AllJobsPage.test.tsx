import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { addCompany, addJob, requestsTo } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { day } from '@/test/time'

const tab = (name: string | RegExp) => within(screen.getByRole('group', { name: '상태 필터' })).getByRole('button', { name })
const rows = () => screen.getAllByRole('row').slice(1)
const searchBox = () => screen.getByRole('searchbox', { name: '공고 검색' })

function addJobs(count: number) {
  for (let index = 1; index <= count; index++) addJob({ jobTitle: `공고 ${index}`, deadline: day(index) })
}

describe('AllJobsPage', () => {
  it('lists 10 jobs by the nearest deadline, with a count on every tab', async () => {
    addJobs(12)
    addJob({ appliedStatus: 'OFFER' })
    renderApp('/jobs')

    expect(await screen.findByText('13건 중 1–10')).toBeInTheDocument()
    expect(rows()).toHaveLength(10)
    expect(rows()[0]).toHaveTextContent('공고 1')
    expect(screen.getByRole('columnheader', { name: '마감일' })).toHaveAttribute('aria-sort', 'ascending')
    expect(await screen.findByRole('button', { name: '전체 13' })).toHaveAttribute('aria-pressed', 'true')
    expect(tab('저장 12')).toBeInTheDocument()
    expect(tab('지원 취소 0')).toBeInTheDocument()
  })

  it('shows the time left only for saved jobs', async () => {
    addJob({ jobTitle: '만료됨', deadline: day(-1), expired: true })
    addJob({ jobTitle: '오늘까지', deadline: day(0) })
    addJob({ jobTitle: '지원함', deadline: day(1), appliedStatus: 'APPLIED', appliedDate: day(-1) })
    addJob({ jobTitle: '남음', deadline: day(3) })
    renderApp('/jobs')

    await screen.findByText('만료됨')
    expect(rows().map((row) => row.textContent)).toEqual([
      '만료됨도담페이저장12월 29일만료',
      '오늘까지도담페이저장12월 30일오늘',
      '지원함도담페이지원 완료12월 29일12월 31일',
      '남음도담페이저장1월 2일D-3',
    ])
  })

  it('keeps the filter when sorting and goes back to the first page', async () => {
    addJobs(12)
    const user = renderApp('/jobs')

    await user.click(await screen.findByRole('button', { name: '2페이지' }))
    expect(await screen.findByText('12건 중 11–12')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?page=2')

    await user.click(tab(/^저장/))
    expect(await screen.findByText('12건 중 1–10')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?status=SAVED')

    await user.click(screen.getByRole('button', { name: '마감일' }))
    await waitFor(() => expect(rows()[0]).toHaveTextContent('공고 12'))
    expect(currentUrl()).toBe('/jobs?status=SAVED&sort=deadline,desc')
  })

  it('searches once after typing stops, and the tabs count the results', async () => {
    addJob({ jobTitle: '백엔드 개발자' })
    addJob({ jobTitle: '디자이너' })
    const user = renderApp('/jobs?status=SAVED')

    await screen.findByText('디자이너')
    await user.type(searchBox(), '백엔드')

    expect(await screen.findByRole('button', { name: '전체 1' })).toBeInTheDocument()
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(currentUrl()).toBe('/jobs?search=백엔드&status=SAVED')
    const searches = requestsTo('GET', '/api/jobs').map((request) => request.query.get('search'))
    expect(searches).toEqual([null, '백엔드'])
  })

  it('restores the list from the URL', async () => {
    addJobs(12)
    renderApp('/jobs?search=공고&sort=deadline,desc&page=2')

    expect(await screen.findByText('12건 중 11–12')).toBeInTheDocument()
    expect(searchBox()).toHaveValue('공고')
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining('공고 2'),
      expect.stringContaining('공고 1'),
    ])
  })

  it('clears the search when the menu link is used', async () => {
    addJob()
    const user = renderApp('/jobs?search=없음')

    await screen.findByText('검색 조건에 맞는 공고가 없습니다.')
    await user.click(screen.getByRole('link', { name: '전체 공고' }))

    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
    expect(searchBox()).toHaveValue('')
  })

  it('goes to the last page when the page is past the end', async () => {
    addJobs(12)
    renderApp('/jobs?page=99')

    expect(await screen.findByText('12건 중 11–12')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?page=2')
  })

  it('ignores values in the URL that it does not know', async () => {
    addJobs(2)
    renderApp('/jobs?status=NOPE&sort=title&page=x')

    expect(await screen.findByText('2건 중 1–2')).toBeInTheDocument()
    const { query } = requestsTo('GET', '/api/jobs')[0]
    expect(Object.fromEntries(query)).toEqual({ sort: 'deadline,asc', page: '0', size: '10' })
  })

  it('tells an empty status apart from having no jobs', async () => {
    addJob()
    renderApp('/jobs?status=OFFER')

    expect(await screen.findByText('이 상태의 공고가 없습니다.')).toBeInTheDocument()
  })

  it('invites to add the first job when there are none', async () => {
    renderApp('/jobs')

    expect(await screen.findByRole('link', { name: '첫 공고 추가' })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('returns from a job to the same filter', async () => {
    addJob({ company: addCompany('가온헬스') })
    const user = renderApp('/jobs?status=SAVED&sort=deadline,desc')

    await user.click(await screen.findByRole('link', { name: '백엔드 개발자' }))
    await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: '전체 공고' }))

    expect(await screen.findByText('1건 중 1–1')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?status=SAVED&sort=deadline,desc')
  })
})
