import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addJob, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { dateTime, timestamp } from '@/test/time'

const filters = () => screen.getByRole('form', { name: '검색 조건' })
const filter = (name: string) => within(filters()).getByRole('combobox', { name })
const location = () => within(filters()).getByRole('textbox', { name: '근무지 조건' })
const titles = () => screen.getAllByRole('rowheader').map((cell) => within(cell).getByRole('link').textContent)
const columns = () => screen.getAllByRole('columnheader').map((cell) => cell.textContent)

describe('Filters of the job list', () => {
  it('combines the filters, keeps them in the URL, and counts the results on the tabs', async () => {
    const gaon = addCompany('가온헬스')
    const dodam = addCompany('도담페이')
    addJob({ jobTitle: '하나', company: gaon, source: '지인 추천', workType: 'REMOTE', deadline: dateTime(3) })
    addJob({ jobTitle: '둘', company: gaon, source: 'LinkedIn', workType: 'REMOTE', deadline: dateTime(4) })
    addJob({ jobTitle: '셋', company: gaon, source: '지인 추천', workType: 'HYBRID', deadline: dateTime(5) })
    addJob({ jobTitle: '넷', company: dodam, source: '지인 추천', workType: 'REMOTE', deadline: dateTime(6) })
    addJob({ jobTitle: '다섯', company: gaon, source: '지인 추천', workType: 'REMOTE', deadline: dateTime(20) })
    const user = renderApp('/jobs')
    await screen.findByText('하나')

    await selectOption(user, filter('회사 조건'), '가온헬스')
    await waitFor(() => expect(titles()).toEqual(['하나', '둘', '셋', '다섯']))
    await selectOption(user, filter('출처 조건'), '지인 추천')
    await waitFor(() => expect(titles()).toEqual(['하나', '셋', '다섯']))
    await selectOption(user, filter('근무 형태 조건'), '원격')
    await waitFor(() => expect(titles()).toEqual(['하나', '다섯']))
    await selectOption(user, filter('마감일 조건'), '7일 안에 마감')
    await waitFor(() => expect(titles()).toEqual(['하나']))

    expect(currentUrl()).toBe(`/jobs?company=${gaon.id}&source=지인+추천&workType=REMOTE&deadline=WITHIN_7_DAYS`)
    expect(await screen.findByRole('button', { name: '전체 1' })).toBeInTheDocument()

    await selectOption(user, filter('마감일 조건'), '마감일 전체')
    await waitFor(() => expect(titles()).toEqual(['하나', '다섯']))
  })

  it('offers only the sources that are in use', async () => {
    addJob({ source: '채용 박람회' })
    addJob({ source: 'LinkedIn', archivedAt: timestamp(-1) })
    const user = renderApp('/jobs')
    await screen.findByRole('table')

    await user.click(filter('출처 조건'))

    await waitFor(() =>
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        '출처 전체',
        'LinkedIn',
        '채용 박람회',
      ]),
    )
  })

  it('filters by location shortly after typing stops, and goes back to the first page', async () => {
    for (let index = 1; index <= 12; index++) addJob({ jobTitle: `공고 ${index}`, location: '서울 성수', deadline: dateTime(index) })
    addJob({ jobTitle: '판교 공고', location: '경기 판교' })
    const user = renderApp('/jobs?page=2')
    await screen.findByText('판교 공고')

    await user.type(location(), '판교')

    expect(await screen.findByText('1건 중 1–1')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?location=판교')
    expect(requestsTo('GET', '/api/jobs').map(({ query }) => query.get('location'))).toEqual([null, '판교'])
  })

  it('restores the filters from the URL, and resets only them', async () => {
    const company = addCompany('가온헬스')
    addJob({ jobTitle: '백엔드 하나', company, location: '성수', appliedStatus: 'APPLIED' })
    addJob({ jobTitle: '백엔드 둘', company: addCompany('도담페이'), appliedStatus: 'APPLIED' })
    addJob({ jobTitle: '디자이너', company })
    const user = renderApp(`/jobs?search=백엔드&status=APPLIED&company=${company.id}&location=성수&deadline=NONE`)

    expect(await screen.findByText('백엔드 하나')).toBeInTheDocument()
    await waitFor(() => expect(filter('회사 조건')).toHaveTextContent('가온헬스'))
    expect(location()).toHaveValue('성수')
    expect(filter('마감일 조건')).toHaveTextContent('마감일 없음')
    expect(titles()).toHaveLength(1)

    await user.click(within(filters()).getByRole('button', { name: '초기화' }))

    await waitFor(() => expect(titles()).toHaveLength(2))
    expect(currentUrl()).toBe('/jobs?search=백엔드&status=APPLIED')
    expect(location()).toHaveValue('')
    expect(filter('회사 조건')).toHaveTextContent('회사 전체')
  })

  it('also drops a location that was just typed when resetting', async () => {
    addJob()
    const user = renderApp('/jobs')
    await screen.findByRole('table')

    await user.type(location(), '판교')
    await user.click(within(filters()).getByRole('button', { name: '초기화' }))

    expect(location()).toHaveValue('')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(currentUrl()).toBe('/jobs')
  })

  it('names every filter without results, and clears them together with the status', async () => {
    const company = addCompany('가온헬스')
    addJob({ company, source: 'LinkedIn' })
    const user = renderApp(
      `/jobs?status=OFFER&company=${company.id}&source=LinkedIn&workType=ON_SITE&location=부산&deadline=PASSED`,
    )

    expect(await screen.findByRole('heading', { name: '조건에 맞는 공고가 없습니다' })).toBeInTheDocument()
    expect(await screen.findByText('회사: 가온헬스')).toBeInTheDocument()
    for (const chip of ['상태: 오퍼', '출처: LinkedIn', '근무 형태: 사무실 출근', '근무지: 부산', '마감일: 마감 지남']) {
      expect(screen.getByText(chip)).toBeInTheDocument()
    }

    await user.click(screen.getByRole('button', { name: '조건 초기화' }))
    expect(await screen.findByText('백엔드 개발자')).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs')
  })

  it('does not take filters without results for an empty list or archive', async () => {
    addJob({ archivedAt: timestamp(-1) })
    renderApp('/jobs?archived=true&location=부산')

    expect(await screen.findByRole('heading', { name: '조건에 맞는 공고가 없습니다' })).toBeInTheDocument()
    expect(screen.getByText('상태: 보관됨')).toBeInTheDocument()
  })

  it('keeps the filters between the tabs, but hides them for drafts', async () => {
    addJob({ location: '성수' })
    const user = renderApp('/jobs?location=성수')
    await screen.findByRole('table')

    await user.click(screen.getByRole('button', { name: /^임시 저장/ }))
    expect(screen.queryByRole('form', { name: '검색 조건' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '항목들' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^저장/ }))
    await screen.findByRole('form', { name: '검색 조건' })
    expect(currentUrl()).toBe('/jobs?status=SAVED&location=성수')
    expect(location()).toHaveValue('성수')
  })

  it('ignores filters in the URL that it does not know', async () => {
    addJob()
    renderApp('/jobs?company=x&workType=NOPE&deadline=NOPE')
    await screen.findByRole('table')
    expect(Object.fromEntries(requestsTo('GET', '/api/jobs')[0].query)).toEqual({
      sort: 'deadline,asc',
      page: '0',
      size: '10',
    })
  })

  it('shows that a filter is set even when its choices do not include it', async () => {
    addJob()
    renderApp('/jobs?company=99999&source=사라진 곳')

    await screen.findByRole('heading', { name: '조건에 맞는 공고가 없습니다' })
    await waitFor(() => expect(filter('회사 조건')).toHaveTextContent('알 수 없는 회사'))
    expect(filter('출처 조건')).toHaveTextContent('사라진 곳')
  })

  it('still lists the jobs when the choices cannot be loaded', async () => {
    server.use(
      http.get('/api/companies', () => problem(500, '서버에서 오류가 발생했습니다.')),
      http.get('/api/jobs/sources', () => problem(500, '서버에서 오류가 발생했습니다.')),
    )
    addJob()
    const user = renderApp('/jobs')

    await screen.findByText('백엔드 개발자')
    await user.click(filter('회사 조건'))
    expect(await screen.findByText('선택지를 불러오지 못했습니다.')).toBeInTheDocument()
  })
})

describe('Columns of the job list', () => {
  const ALL = ['공고', '회사', '상태', '출처', '연봉', '지원일', '마감일', '남은 기간']

  it('hides columns, keeps the menu open, and remembers the choice', async () => {
    addJob({ source: 'LinkedIn', deadline: dateTime(3) })
    const user = renderApp('/jobs')
    await screen.findByRole('table')
    expect(columns()).toEqual(ALL)

    await user.click(screen.getByRole('button', { name: '항목들' }))
    const menu = screen.getByRole('group', { name: '표시할 항목' })
    expect(within(menu).getAllByRole('menuitemcheckbox').map((item) => item.textContent)).toEqual(ALL.slice(1))
    await user.click(within(menu).getByRole('menuitemcheckbox', { name: '출처' }))
    await user.click(within(menu).getByRole('menuitemcheckbox', { name: '남은 기간' }))
    expect(within(menu).getByRole('menuitemcheckbox', { name: '출처' })).not.toBeChecked()
    await user.keyboard('{Escape}')

    expect(columns()).toEqual(['공고', '회사', '상태', '연봉', '지원일', '마감일'])
    expect(screen.queryByRole('cell', { name: 'LinkedIn' })).not.toBeInTheDocument()
    expect(screen.queryByText('D-3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await user.click(screen.getByRole('link', { name: '모든 공고' }))
    await screen.findByRole('table')
    expect(columns()).toEqual(['공고', '회사', '상태', '연봉', '지원일', '마감일'])
  })

  it('shares the choice with the archive, where the button to restore a job always stays', async () => {
    localStorage.setItem('hiddenJobColumns', '["company","date","timeLeft"]')
    addJob({ archivedAt: timestamp(-1) })
    const user = renderApp('/jobs?archived=true')
    await screen.findByRole('table')

    expect(columns()).toEqual(['공고', '상태', '출처', '연봉', '지원일', '작업'])
    await user.click(screen.getByRole('button', { name: '항목들' }))
    expect(screen.getAllByRole('menuitemcheckbox').map((item) => item.textContent)).toEqual([
      '회사',
      '상태',
      '출처',
      '연봉',
      '지원일',
      '보관일',
    ])
    await user.click(screen.getByRole('menuitemcheckbox', { name: '보관일' }))
    await user.keyboard('{Escape}')
    expect(columns()).toContain('보관일')
  })

  it.each(['{', '5', '["nope", 3]'])('shows every column when the kept choice is %s', async (kept) => {
    localStorage.setItem('hiddenJobColumns', kept)
    addJob()
    renderApp('/jobs')

    await screen.findByRole('table')
    expect(columns()).toEqual(ALL)
  })
})
