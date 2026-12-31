import { screen, waitFor, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addJob, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { dateTime, day, timestamp } from '@/test/time'

const tab = (name: string | RegExp) => within(screen.getByRole('group', { name: '상태 필터' })).getByRole('button', { name })
const rows = () => screen.getAllByRole('row').slice(1)
const sort = () => screen.getByRole('combobox', { name: '정렬 기준' })
const searchBox = () => screen.getByRole('searchbox', { name: '공고 검색' })

function addJobs(count: number) {
  for (let index = 1; index <= count; index++) addJob({ jobTitle: `공고 ${index}`, deadline: dateTime(index) })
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
    addJob({ jobTitle: '만료됨', deadline: dateTime(-1), expired: true })
    addJob({ jobTitle: '방금 지남', deadline: dateTime(0, '09:00'), expired: true })
    addJob({ jobTitle: '오늘까지', deadline: dateTime(0) })
    addJob({ jobTitle: '지원함', deadline: dateTime(1), appliedStatus: 'APPLIED', appliedDate: day(-1) })
    addJob({ jobTitle: '남음', deadline: dateTime(3) })
    renderApp('/jobs')

    await screen.findByText('만료됨')
    expect(rows().map((row) => row.textContent)).toEqual([
      '만만료됨도담페이저장–––12월 29일만료',
      '방방금 지남도담페이저장–––12월 30일만료',
      '오오늘까지도담페이저장–––12월 30일오늘',
      '지지원함도담페이지원 완료––12월 29일12월 31일',
      '남남음도담페이저장–––1월 2일D-3',
    ])
  })

  it('shows the location, source, and salary of a job, and a dash for a missing deadline', async () => {
    addJob({
      jobTitle: 'Java 개발자',
      location: '서울 강남',
      source: 'Indeed',
      salaryCurrency: 'KRW',
      salaryMin: 55_000_000,
      salaryMax: 70_000_000,
    })
    renderApp('/jobs')

    await screen.findByText('Java 개발자')
    expect(within(rows()[0]).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '도담페이',
      '저장',
      'Indeed',
      '5,500만~7,000만 원',
      '–',
      '–',
      '',
    ])
    expect(within(rows()[0]).getByRole('rowheader')).toHaveTextContent('Java 개발자서울 강남')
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

    await selectOption(user, sort(), '마감일 늦은순')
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

    await screen.findByRole('heading', { name: '\'없음\'과 맞는 공고가 없습니다' })
    await user.click(screen.getByRole('link', { name: '모든 공고' }))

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
    const user = renderApp('/jobs?status=OFFER')

    expect(await screen.findByRole('heading', { name: '오퍼 상태인 공고가 없습니다' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '조건 초기화' }))
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs')
  })

  it('names the search and the status without results, and clears either', async () => {
    addJob({ jobTitle: '쿠버네티스 엔지니어' })
    addJob({ jobTitle: '디자이너', appliedStatus: 'OFFER' })
    const user = renderApp('/jobs?search=쿠버네티스&status=OFFER')

    await screen.findByRole('heading', { name: "'쿠버네티스'와 맞는 공고가 없습니다" })
    expect(screen.getByText('검색어: 쿠버네티스')).toBeInTheDocument()
    expect(screen.getByText('상태: 오퍼')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '조건 초기화' }))
    expect(await screen.findByText('쿠버네티스 엔지니어')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?search=쿠버네티스')
    // The button that was pressed is gone.
    expect(screen.getByRole('heading', { level: 1, name: '모든 공고' })).toHaveFocus()

    await user.click(tab(/^오퍼/))
    await user.click(await screen.findByRole('button', { name: '검색어 지우기' }))
    expect(await screen.findByText('디자이너')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?status=OFFER')
    expect(searchBox()).toHaveValue('')
  })

  it('does not say that a new filter has no results before it is loaded', async () => {
    addJob()
    const user = renderApp('/jobs?status=OFFER')
    await screen.findByRole('heading', { name: '오퍼 상태인 공고가 없습니다' })
    server.use(http.get('/api/jobs', async () => void (await delay(200))))

    await user.click(tab(/^저장/))
    expect(screen.queryByRole('heading', { name: /상태인 공고가 없습니다/ })).not.toBeInTheDocument()
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
  })

  it('shows placeholders in the table while the list loads slowly', async () => {
    addJob()
    server.use(http.get('/api/jobs', async () => void (await delay(700))))
    renderApp('/jobs')

    expect(await screen.findByText('불러오는 중입니다')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: '회사' })).toBeInTheDocument()
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
    expect(screen.queryByText('불러오는 중입니다')).not.toBeInTheDocument()
  })

  it('loads the list and the counts again after a failure', async () => {
    addJob()
    server.use(
      http.get('/api/jobs', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }),
      http.get('/api/jobs/status-counts', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }),
    )
    const user = renderApp('/jobs')

    await user.click(await screen.findByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '전체 1' })).toBeInTheDocument()
  })

  it('invites to add the first job when there are none', async () => {
    renderApp('/jobs')

    expect(await screen.findByRole('link', { name: '첫 공고 추가' })).toBeInTheDocument()
  })

  it('lists archived jobs on their own, the last one archived first', async () => {
    addJob({ jobTitle: '남은 공고' })
    addJob({ jobTitle: '먼저 보관', archivedAt: timestamp(-9), appliedStatus: 'REJECTED', deadline: dateTime(-20) })
    const last = addJob({ jobTitle: '나중에 보관', archivedAt: timestamp(-1), appliedStatus: 'WITHDRAWN' })
    const user = renderApp('/jobs?status=SAVED')

    await user.click(await screen.findByRole('button', { name: '보관됨 2' }))
    await waitFor(() =>
      expect(rows().map((row) => row.textContent)).toEqual([
        '나나중에 보관도담페이지원 취소–––12월 29일보관 해제',
        '먼먼저 보관도담페이불합격–––12월 21일보관 해제',
      ]),
    )
    expect(currentUrl()).toBe('/jobs?archived=true')
    expect(tab('전체 1')).toHaveAttribute('aria-pressed', 'false')

    // Restoring it from its page puts it back in the list.
    await user.click(screen.getByRole('link', { name: '나중에 보관' }))
    await user.click(await screen.findByRole('button', { name: '보관 해제' }))
    await screen.findByRole('button', { name: '보관' })
    expect(last.archivedAt).toBeNull()
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: '모든 공고' }))
    expect(await screen.findByRole('button', { name: '보관됨 1' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(tab(/^지원 취소/))
    expect(await screen.findByText('나중에 보관')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?status=WITHDRAWN')
  })

  it('sorts archived jobs by when they were archived, apart from the sorting by deadline', async () => {
    addJob({ jobTitle: '먼저 보관', archivedAt: timestamp(-9) })
    addJob({ jobTitle: '나중에 보관', archivedAt: timestamp(-1) })
    const user = renderApp('/jobs?sort=deadline,desc')

    await user.click(await screen.findByRole('button', { name: '보관됨 2' }))
    await waitFor(() => expect(sort()).toHaveTextContent('최근 보관순'))
    await waitFor(() => expect(rows()[0]).toHaveTextContent('나중에 보관'))
    expect(screen.getByRole('columnheader', { name: '보관일' })).toHaveAttribute('aria-sort', 'descending')

    await selectOption(user, sort(), '오래전 보관순')
    await waitFor(() => expect(rows()[0]).toHaveTextContent('먼저 보관'))
    expect(currentUrl()).toBe('/jobs?archived=true&sort=archivedAt,asc')
  })

  it('restores a job from the archive, and undoes that with the same date', async () => {
    const archivedAt = timestamp(-9)
    const job = addJob({ archivedAt })
    const user = renderApp('/jobs?archived=true')

    await user.click(await screen.findByRole('button', { name: '도담페이 백엔드 개발자 보관 해제' }))

    expect(await screen.findByText('도담페이 백엔드 개발자 공고의 보관을 해제했습니다.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '보관한 공고가 없습니다' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '전체 1' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: '모든 공고' })).toHaveFocus()
    expect(job.archivedAt).toBeNull()

    await user.click(screen.getByRole('button', { name: '실행 취소' }))
    expect(await screen.findByRole('link', { name: '백엔드 개발자' })).toBeInTheDocument()
    expect(screen.queryByText(/보관을 해제했습니다/)).not.toBeInTheDocument()
    expect(job.archivedAt).toBe(archivedAt)
  })

  it('says why a job was not restored, and keeps it in the list', async () => {
    server.use(http.delete('/api/jobs/:id/archive', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const job = addJob({ archivedAt: timestamp(-1) })
    const user = renderApp('/jobs?archived=true')

    await user.click(await screen.findByRole('button', { name: /보관 해제/ }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('보관을 해제하지 못했습니다')
    expect(alert).toHaveTextContent('도담페이 백엔드 개발자 공고는 아직 보관되어 있습니다. 서버에서 오류가 발생했습니다.')
    expect(rows()).toHaveLength(1)

    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText(/공고의 보관을 해제했습니다/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(job.archivedAt).toBeNull()
  })

  it('offers to undo again when undoing failed', async () => {
    server.use(http.put('/api/jobs/:id/archive', () => problem(500, '서버에서 오류가 발생했습니다.')))
    addJob({ archivedAt: timestamp(-1) })
    const user = renderApp('/jobs?archived=true')
    await user.click(await screen.findByRole('button', { name: /보관 해제/ }))
    await user.click(await screen.findByRole('button', { name: '실행 취소' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('되돌리지 못했습니다')
    // One message at a time, in the same corner.
    expect(screen.queryByRole('button', { name: '실행 취소' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '알림 닫기' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '실행 취소' })).toBeInTheDocument()
  })

  it('does not call the list empty when every job is archived', async () => {
    addJob({ archivedAt: timestamp(-1) })
    const user = renderApp('/jobs')

    expect(await screen.findByRole('heading', { name: '공고를 모두 보관했습니다' })).toBeInTheDocument()
    expect(screen.queryByText('백엔드 개발자')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '보관됨 보기' }))
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
  })

  it('opens the results when searching from another page', async () => {
    addJob({ jobTitle: '백엔드 개발자' })
    addJob({ jobTitle: '디자이너' })
    const user = renderApp('/')

    await user.type(searchBox(), '디자{Enter}')

    expect(await screen.findByText('1건 중 1–1')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?search=디자')
    expect(searchBox()).toHaveValue('디자')
  })

  it('does not filter by text that was typed on another page but not searched for', async () => {
    addJob()
    const user = renderApp('/')

    await user.type(searchBox(), '없는 말')
    await user.click(screen.getByRole('link', { name: '모든 공고' }))

    expect(await screen.findByText('1건 중 1–1')).toBeInTheDocument()
    expect(searchBox()).toHaveValue('')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(currentUrl()).toBe('/jobs')
  })

  it('returns from a job to the same filter', async () => {
    addJob({ company: addCompany('가온헬스') })
    const user = renderApp('/jobs?status=SAVED&sort=deadline,desc')

    await user.click(await screen.findByRole('link', { name: '백엔드 개발자' }))
    await screen.findByRole('heading', { level: 1, name: '백엔드 개발자' })
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: '모든 공고' }))

    expect(await screen.findByText('1건 중 1–1')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?status=SAVED&sort=deadline,desc')
  })
})
