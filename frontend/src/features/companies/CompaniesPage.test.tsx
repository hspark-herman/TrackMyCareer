import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { recordDownloads } from '@/test/downloads'
import { addCompany, addJob, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { dateTime, day, timestamp } from '@/test/time'

const main = () => within(screen.getByRole('main'))
const card = async (name: string) => (await main().findByRole('heading', { level: 2, name })).closest('li')!
const summary = () => within(main().getByRole('region', { name: '회사 요약' }))
const figure = (name: string) => summary().getByRole('heading', { name }).parentElement!.parentElement!

/** The companies that are shown, in order. */
const names = () => main().getAllByRole('button', { name: /메뉴$/ }).map((button) => button.getAttribute('aria-label')!.slice(0, -3))

type User = ReturnType<typeof renderApp>

async function chooseFilter(user: User, name: string) {
  await user.click(main().getByRole('button', { name: /^필터/ }))
  await user.click(await screen.findByRole('checkbox', { name }))
  await user.keyboard('{Escape}')
}

async function openMenu(user: User, company: string, item: string) {
  await user.click(await main().findByRole('button', { name: `${company} 메뉴` }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
}

function addCompanies() {
  const gaon = addCompany('가온헬스', null, '헬스케어', timestamp(-40))
  addJob({
    company: gaon,
    appliedStatus: 'OFFER',
    appliedDate: day(-20),
    firstResponseDate: day(-16),
    salaryCurrency: 'KRW',
    salaryMin: 60_000_000,
    salaryMax: 70_000_000,
    createdAt: timestamp(-20),
  })
  addJob({ company: gaon, appliedStatus: 'REJECTED', appliedDate: day(-20), firstResponseDate: day(-15), createdAt: timestamp(-19) })
  addJob({ company: gaon, appliedStatus: 'WITHDRAWN', createdAt: timestamp(-18) })
  const dodam = addCompany('도담페이', null, '결제 인프라', timestamp(-3))
  addJob({ company: dodam, appliedStatus: 'INTERVIEWING', createdAt: timestamp(-1) })
  addJob({ company: dodam, appliedStatus: 'INTERVIEWING', createdAt: timestamp(-2) })
  addJob({ company: dodam, appliedStatus: 'INTERVIEWING', archivedAt: timestamp(-2), createdAt: timestamp(-2) })
  addJob({ company: dodam, deadline: dateTime(3, '18:00'), createdAt: timestamp(-3) })
  addCompany('Acme', null, null, timestamp(0))
  const saerom = addCompany('새롬모빌리티', null, null, timestamp(-10))
  addJob({ company: saerom, deadline: dateTime(20), createdAt: timestamp(-9) })
  return { gaon, dodam, saerom }
}

beforeEach(() => localStorage.clear())

describe('CompaniesPage', () => {
  it('opens from the top bar with figures about all companies', async () => {
    addCompanies()
    const user = renderApp('/')

    await user.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('link', { name: '회사들' }))

    expect(await main().findByText('회사 4곳 · 총 공고 8건')).toBeInTheDocument()
    expect(figure('등록한 회사')).toHaveTextContent('등록한 회사04이번 달 +3')
    expect(figure('진행 중')).toHaveTextContent('진행 중02진행 중인 지원이 있는 회사')
    expect(figure('면접 진행')).toHaveTextContent('면접 진행01공고 2건에서')
    expect(figure('평균 응답')).toHaveTextContent('평균 응답4.5일지원 후 첫 회신까지')
  })

  it('exports the companies that match, in the order of the list', async () => {
    const downloads = recordDownloads()
    const { gaon, dodam } = addCompanies()
    const user = renderApp('/companies?sort=name')
    await card('가온헬스')

    await chooseFilter(user, '진행 중인 지원 있음')
    await user.click(main().getByRole('button', { name: '내보내기' }))

    expect(await screen.findByText('회사 2곳을 CSV로 받았습니다.')).toBeInTheDocument()
    expect(downloads).toEqual([`track-my-career-companies-${day(0)}-1000.csv`])
    expect(requestsTo('GET', '/api/companies/export')[0].query.get('ids')).toBe(`${gaon.id},${dodam.id}`)
  })

  it('has nothing to export without results, or before the first company', async () => {
    renderApp('/companies')
    await main().findByRole('heading', { name: '아직 등록한 회사가 없습니다' })
    expect(main().queryByRole('button', { name: '내보내기' })).not.toBeInTheDocument()
    cleanup()

    addCompany('도담페이')
    renderApp('/companies?search=없음')
    await main().findByRole('heading', { name: '조건에 맞는 회사가 없습니다' })
    expect(main().getByRole('button', { name: '내보내기' })).toBeDisabled()
  })

  it('has no average before the first response', async () => {
    addCompany('도담페이')
    renderApp('/companies')

    await card('도담페이')
    expect(figure('평균 응답')).toHaveTextContent('–')
  })

  it('describes each company on a card', async () => {
    const { gaon, dodam } = addCompanies()
    renderApp('/companies')

    const first = await card('가온헬스')
    expect(first).toHaveTextContent('헬스케어 · 6,000만~7,000만 원')
    expect(first).toHaveTextContent('03 공고1개 진행 중오퍼 1면접 0지원 0불합격 1')
    expect(first).toHaveTextContent('최근 활동 18일 전마감 –')
    expect(within(first).getByRole('link', { name: '가온헬스' })).toHaveAttribute('href', `/companies/${gaon.id}`)
    const second = await card('도담페이')
    // The archived job is only in the number of jobs.
    expect(second).toHaveTextContent('04 공고2개 진행 중면접 2지원 0불합격 0')
    expect(second).toHaveTextContent('최근 활동 어제마감 3일 뒤')
    expect(within(second).getByRole('link', { name: '04 공고' })).toHaveAttribute('href', `/companies/${dodam.id}`)
    expect(await card('새롬모빌리티')).toHaveTextContent('마감 3주 뒤')
  })

  it('sorts by recent activity, name, number of jobs, and deadline', async () => {
    addCompanies()
    const user = renderApp('/companies')
    await card('Acme')

    expect(names()).toEqual(['Acme', '도담페이', '새롬모빌리티', '가온헬스'])
    const sort = () => main().getByRole('combobox', { name: '정렬 기준' })
    await selectOption(user, sort(), '회사명순')
    expect(names()).toEqual(['가온헬스', '도담페이', '새롬모빌리티', 'Acme'])
    await selectOption(user, sort(), '공고 많은순')
    expect(names()).toEqual(['도담페이', '가온헬스', '새롬모빌리티', 'Acme'])
    await selectOption(user, sort(), '마감 가까운순')
    expect(names().slice(0, 2)).toEqual(['도담페이', '새롬모빌리티'])
    expect(currentUrl()).toBe('/companies?sort=deadline')
  })

  it('searches the names, whatever their case', async () => {
    addCompanies()
    const user = renderApp('/companies')
    await card('Acme')

    await user.type(main().getByRole('searchbox', { name: '회사명 검색' }), 'ACM')

    await waitFor(() => expect(names()).toEqual(['Acme']))
    expect(currentUrl()).toBe('/companies?search=ACM')
  })

  it('combines filters', async () => {
    addCompanies()
    const user = renderApp('/companies')
    await card('Acme')

    await chooseFilter(user, '진행 중인 지원 있음')
    await waitFor(() => expect(names()).toEqual(['도담페이', '가온헬스']))
    await chooseFilter(user, '7일 안에 마감')
    await waitFor(() => expect(names()).toEqual(['도담페이']))
    expect(main().getByRole('button', { name: /^필터/ })).toHaveTextContent('2')
    expect(currentUrl()).toBe('/companies?filter=active&filter=dueSoon')

    await chooseFilter(user, '공고 없음')
    expect(await main().findByRole('heading', { name: '조건에 맞는 회사가 없습니다' })).toBeInTheDocument()
    await user.click(main().getByRole('button', { name: '조건 초기화' }))
    await waitFor(() => expect(names()).toHaveLength(4))
    expect(currentUrl()).toBe('/companies')
    expect(main().getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('filters companies with interviews', async () => {
    addCompanies()
    renderApp('/companies?filter=interviewing')

    await card('도담페이')
    expect(names()).toEqual(['도담페이'])
  })

  it('shows 9 cards per page, and returns to the first page when the conditions change', async () => {
    for (let number = 10; number <= 20; number++) addCompany(`회사 ${number}`)
    const user = renderApp('/companies?sort=name&page=2')

    await waitFor(() => expect(names()).toEqual(['회사 19', '회사 20']))
    expect(main().getByText('11곳 중 10–11')).toBeInTheDocument()
    await user.type(main().getByRole('searchbox', { name: '회사명 검색' }), '회사')
    await waitFor(() => expect(names()).toHaveLength(9))
    expect(currentUrl()).toBe('/companies?search=회사&sort=name')
  })

  it('shows the last page when the address asks for a later one', async () => {
    addCompany('도담페이')
    renderApp('/companies?page=5')

    await card('도담페이')
    expect(main().getByText('1곳 중 1–1')).toBeInTheDocument()
  })

  it('shows a table with 10 per page, and remembers it', async () => {
    for (let number = 10; number <= 20; number++) addCompany(`회사 ${number}`)
    addCompanies()
    const user = renderApp('/companies')
    await user.click(await main().findByRole('button', { name: '표' }))

    const table = within(main().getByRole('table', { name: '회사 목록' }))
    expect(names()).toHaveLength(10)
    expect(table.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      '회사', '연봉', '공고', '진행 중', '진행 상황', '최근 활동', '마감', '메뉴',
    ])
    expect(table.getByRole('row', { name: /^도담페이/ })).toHaveTextContent(
      '도담페이결제 인프라–042개 진행 중면접 2지원 0불합격 0어제3일 뒤',
    )

    cleanup()
    renderApp('/companies')
    expect(await main().findByRole('table', { name: '회사 목록' })).toBeInTheDocument()
  })

  it('says when no company is registered', async () => {
    renderApp('/companies')

    expect(await main().findByRole('heading', { name: '아직 등록한 회사가 없습니다' })).toBeInTheDocument()
    expect(main().queryByRole('region', { name: '회사 요약' })).not.toBeInTheDocument()
  })

  it('says why the list could not be loaded', async () => {
    server.use(http.get('/api/companies', () => problem(500, '서버 오류입니다.'), { once: true }))
    addCompany('도담페이')
    const user = renderApp('/companies')

    expect(await main().findByRole('heading', { name: '데이터를 불러오지 못했습니다' })).toBeInTheDocument()
    await user.click(main().getByRole('button', { name: '다시 시도' }))
    expect(await card('도담페이')).toBeInTheDocument()
  })
})

describe('adding a company from the list', () => {
  async function openDialog(user: User) {
    await user.click(await main().findByRole('button', { name: '새 회사 추가' }))
    return within(await screen.findByRole('dialog', { name: '새 회사 추가' }))
  }

  it('goes on to a new job of that company', async () => {
    const user = renderApp('/companies')
    const dialog = await openDialog(user)
    expect(dialog.getByRole('checkbox', { name: '저장 후 공고 추가하기' })).toBeChecked()

    await user.type(dialog.getByLabelText(/^회사 이름/), '가온헬스')
    await user.type(dialog.getByLabelText('업종'), '헬스케어{Enter}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await main().findByRole('heading', { level: 1, name: '신규 공고' })).toBeInTheDocument()
    expect(currentUrl()).toBe(`/jobs/new?companyId=${db.companies[0].id}`)
    await waitFor(() => expect(main().getByRole('combobox', { name: /^회사/ })).toHaveTextContent('가온헬스'))
    expect(requestsTo('POST', '/api/companies')[0].body).toEqual({ companyName: '가온헬스', industry: '헬스케어', about: null })
  })

  it('stays on the list when the box is cleared', async () => {
    const user = renderApp('/companies')
    const dialog = await openDialog(user)

    await user.click(dialog.getByRole('checkbox', { name: '저장 후 공고 추가하기' }))
    await user.type(dialog.getByLabelText(/^회사 이름/), '가온헬스{Enter}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await card('가온헬스')).toBeInTheDocument()
    expect(currentUrl()).toBe('/companies')
  })

  it('does not add the same name twice', async () => {
    addCompany('Acme')
    const user = renderApp('/companies')
    await card('Acme')
    const dialog = await openDialog(user)

    await user.type(dialog.getByLabelText(/^회사 이름/), 'acme')

    expect(dialog.getByLabelText(/^회사 이름/)).toHaveAccessibleDescription(
      '이미 등록된 회사 이름입니다. 다른 이름을 입력하세요.',
    )
    expect(dialog.getByRole('button', { name: '추가' })).toBeDisabled()
  })
})

describe('the menu of a company', () => {
  it('edits the company', async () => {
    addCompany('도담페이', '간편결제', '결제')
    const user = renderApp('/companies')
    await openMenu(user, '도담페이', '수정')
    const dialog = within(await screen.findByRole('dialog', { name: '회사 수정' }))
    const name = dialog.getByLabelText(/^회사 이름/)
    expect(name).toHaveValue('도담페이')
    expect(dialog.getByLabelText('업종')).toHaveValue('결제')
    expect(dialog.getByLabelText('회사 소개')).toHaveValue('간편결제')
    // Its own name is not a duplicate.
    expect(dialog.getByRole('button', { name: '저장' })).toBeEnabled()

    await user.type(name, ' (판교)')
    await user.clear(dialog.getByLabelText('업종'))
    await user.click(dialog.getByRole('button', { name: '저장' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await card('도담페이 (판교)')).toBeInTheDocument()
    expect(requestsTo('PUT', `/api/companies/${db.companies[0].id}`)[0].body).toEqual({
      companyName: '도담페이 (판교)', industry: null, about: '간편결제',
    })
    await waitFor(() => expect(main().getByRole('button', { name: '도담페이 (판교) 메뉴' })).toHaveFocus())
  })

  it('shows what the server says about the name', async () => {
    addCompany('도담페이')
    server.use(http.put('/api/companies/:id', () => problem(409, '같은 이름의 회사가 이미 있습니다: 가온')))
    const user = renderApp('/companies')
    await openMenu(user, '도담페이', '수정')
    const dialog = within(await screen.findByRole('dialog', { name: '회사 수정' }))

    await user.type(dialog.getByLabelText(/^회사 이름/), '2{Enter}')

    expect(await dialog.findByText('이미 등록된 회사 이름입니다. 다른 이름을 입력하세요.')).toBeInTheDocument()
  })

  it('deletes a company without jobs', async () => {
    addCompany('다온테크')
    addCompany('도담페이')
    const user = renderApp('/companies')
    await openMenu(user, '다온테크', '삭제')
    const dialog = await screen.findByRole('alertdialog', { name: '이 회사를 삭제할까요?' })
    expect(dialog).toHaveTextContent(
      '다온테크와 회사 소개가 삭제됩니다. 등록된 공고는 없습니다. 삭제한 뒤에는 되돌릴 수 없습니다.',
    )

    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(names()).toEqual(['도담페이']))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('says why a company with jobs cannot be deleted', async () => {
    const company = addCompany('가온헬스')
    addJob({ company })
    addJob({ company, archivedAt: timestamp(-1) })
    const user = renderApp('/companies')
    await openMenu(user, '가온헬스', '삭제')

    const dialog = await screen.findByRole('alertdialog', { name: '삭제할 수 없는 회사입니다' })
    expect(dialog).toHaveTextContent(
      '가온헬스에 등록된 공고가 2건 있습니다. 공고를 먼저 삭제하거나 다른 회사로 옮긴 뒤 다시 시도하세요.',
    )
    expect(within(dialog).queryByRole('button', { name: '삭제' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: '공고 보기' })).toHaveAttribute('href', `/companies/${company.id}`)
    await user.click(within(dialog).getByRole('button', { name: '닫기' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })
})
