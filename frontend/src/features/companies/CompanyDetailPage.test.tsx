import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addInterview, addJob, addNote, db, problem, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { dateTime, day, timestamp } from '@/test/time'

const main = () => within(screen.getByRole('main'))
const heading = (name: string) => main().findByRole('heading', { level: 1, name })
const section = (name: string) => main().getByRole('region', { name })
const items = (name: string) => within(section(name)).findAllByRole('listitem')
const figure = (name: string) =>
  within(section('회사 요약')).getByRole('heading', { name }).parentElement!

function addGaon() {
  const company = addCompany('가온헬스', '병원 예약 서비스', '헬스케어', timestamp(-35))
  const offer = addJob({
    company,
    jobTitle: '백엔드 개발자',
    appliedStatus: 'OFFER',
    appliedDate: day(-33),
    location: '서울 역삼',
    workType: 'HYBRID',
    salaryCurrency: 'KRW',
    salaryMin: 60_000_000,
    salaryMax: 70_000_000,
    createdAt: timestamp(-33),
  })
  const saved = addJob({ company, jobTitle: '데이터 엔지니어', deadline: dateTime(3, '18:00'), createdAt: timestamp(-1) })
  const archived = addJob({ company, jobTitle: '프론트엔드 개발자', appliedStatus: 'REJECTED', archivedAt: timestamp(-2) })
  return { company, offer, saved, archived }
}

describe('CompanyDetailPage', () => {
  it('shows the company with figures about its jobs', async () => {
    const { company, offer } = addGaon()
    addInterview(offer, dateTime(-12, '16:00'))
    renderApp(`/companies/${company.id}`)

    expect((await heading('가온헬스')).closest('header')).toHaveTextContent('헬스케어1개 진행 중최근 활동 어제')
    await waitFor(() => expect(figure('면접')).toHaveTextContent('면접01지난 면접 12일 전'))
    expect(figure('공고')).toHaveTextContent('공고03등록한 공고')
    expect(figure('진행 중')).toHaveTextContent('진행 중01오퍼 1')
    expect(figure('가까운 마감')).toHaveTextContent('가까운 마감3일 뒤1월 2일 (토) 18:00')
    expect(section('회사 소개')).toHaveTextContent(
      '병원 예약 서비스업종헬스케어연봉6,000만~7,000만 원등록일2026년 11월 25일',
    )
    expect(within(screen.getByRole('navigation', { name: '현재 위치' })).getByRole('link')).toHaveAttribute('href', '/companies')
  })

  it('lists its jobs, with archived ones marked', async () => {
    const { company, offer } = addGaon()
    renderApp(`/companies/${company.id}`)
    await heading('가온헬스')

    const [first, second, third] = await items('공고')
    expect(first).toHaveTextContent('백엔드 개발자오퍼서울 역삼 · 하이브리드6,000만~7,000만 원지원일 11월 27일')
    expect(within(first).getByRole('link')).toHaveAttribute('href', `/jobs/${offer.id}`)
    expect(second).toHaveTextContent('데이터 엔지니어저장–마감일 1월 2일')
    expect(third).toHaveTextContent('프론트엔드 개발자불합격보관됨')
    expect(section('공고')).toHaveTextContent('3개')
    expect(section('공고')).toHaveTextContent('오퍼 1면접 0지원 0불합격 0')
    expect(within(section('공고')).getByRole('link', { name: '공고 추가' })).toHaveAttribute(
      'href', `/jobs/new?companyId=${company.id}`,
    )
  })

  it('lists interviews and notes of jobs that are not archived, the latest first', async () => {
    const { company, offer, saved, archived } = addGaon()
    addInterview(offer, dateTime(-12, '16:00'), { title: '최종 면접', result: 'PASSED' })
    addInterview(saved, dateTime(1, '10:00'), { title: '전화 면접' })
    addInterview(archived, dateTime(-5), { title: '숨긴 면접' })
    addNote(offer, '재택 일수 확인하기', new Date(2026, 11, 29, 19, 30).toISOString())
    addNote(archived, '숨긴 메모', timestamp(-3))
    renderApp(`/companies/${company.id}`)
    await heading('가온헬스')

    const interviews = await items('면접')
    expect(interviews).toHaveLength(2)
    expect(interviews[0]).toHaveTextContent('전화 면접데이터 엔지니어12월 31일 (목) 10:00내일 - 예정')
    expect(interviews[1]).toHaveTextContent('최종 면접백엔드 개발자12월 18일 (금) 16:0012일 전 - 통과')
    expect(within(interviews[1]).getByRole('link', { name: '백엔드 개발자' })).toHaveAttribute(
      'href', `/jobs/${offer.id}?tab=interviews`,
    )
    expect(figure('면접')).toHaveTextContent('면접02다음 면접 내일')
    const notes = await items('메모')
    expect(notes).toHaveLength(1)
    expect(notes[0]).toHaveTextContent('12월 29일 (화) 19:30 - 어제 · 백엔드 개발자재택 일수 확인하기')
    expect(within(notes[0]).getByRole('link')).toHaveAttribute('href', `/jobs/${offer.id}?tab=notes`)
  })

  it('says what is missing of a company without jobs', async () => {
    const company = addCompany('다온테크')
    renderApp(`/companies/${company.id}`)

    await heading('다온테크')
    expect(await main().findByText('아직 이 회사의 공고가 없습니다. 관심 있는 공고를 추가해 두세요.')).toBeInTheDocument()
    expect(await main().findByText('기록한 면접이 없습니다.')).toBeInTheDocument()
    expect(await main().findByText('아직 메모가 없습니다.')).toBeInTheDocument()
    expect(figure('진행 중')).toHaveTextContent('진행 중인 지원 없음')
    expect(figure('면접')).toHaveTextContent('기록한 면접 없음')
    expect(figure('가까운 마감')).toHaveTextContent('–저장해 둔 공고 없음')
  })

  it('edits the company', async () => {
    const company = addCompany('다온테크')
    const user = renderApp(`/companies/${company.id}`)
    await user.click(await main().findByRole('button', { name: '수정' }))
    const dialog = within(await screen.findByRole('dialog', { name: '회사 수정' }))

    await user.type(dialog.getByLabelText('업종'), '제조{Enter}')

    await waitFor(() => expect(section('회사 소개')).toHaveTextContent('업종제조'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('goes back to the list after deleting the company', async () => {
    const company = addCompany('다온테크')
    const user = renderApp(`/companies/${company.id}`)
    await user.click(await main().findByRole('button', { name: '삭제' }))
    const dialog = within(await screen.findByRole('alertdialog', { name: '이 회사를 삭제할까요?' }))

    await user.click(dialog.getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(currentUrl()).toBe('/companies'))
    expect(db.companies).toEqual([])
  })

  it('does not delete a company with jobs', async () => {
    const { company } = addGaon()
    const user = renderApp(`/companies/${company.id}`)
    await user.click(await main().findByRole('button', { name: '삭제' }))

    const dialog = await screen.findByRole('alertdialog', { name: '삭제할 수 없는 회사입니다' })
    expect(dialog).toHaveTextContent('등록된 공고가 3건 있습니다')
    // The jobs are already on this page.
    expect(within(dialog).queryByRole('link')).not.toBeInTheDocument()
  })

  it('says when the company does not exist', async () => {
    renderApp('/companies/999')

    expect(await heading('회사를 찾을 수 없습니다')).toBeInTheDocument()
    expect(main().getByRole('link', { name: '모든 회사 보기' })).toHaveAttribute('href', '/companies')
  })

  it('shows an error only in the part that could not be loaded', async () => {
    const { company } = addGaon()
    server.use(http.get('/api/notes', () => problem(500, '메모를 읽지 못했습니다.'), { once: true }))
    const user = renderApp(`/companies/${company.id}`)

    await main().findByText('메모를 읽지 못했습니다.')
    expect(await items('공고')).toHaveLength(3)
    await user.click(within(section('메모')).getByRole('button', { name: '다시 시도' }))
    expect(await main().findByText('아직 메모가 없습니다.')).toBeInTheDocument()
  })
})

describe('links to a company', () => {
  it('leads from job detail and the job list to the company', async () => {
    const { company, offer } = addGaon()
    const user = renderApp(`/jobs/${offer.id}`)
    await heading('백엔드 개발자')

    const links = main().getAllByRole('link', { name: '가온헬스' })
    expect(links.map((link) => link.getAttribute('href'))).toEqual([`/companies/${company.id}`, `/companies/${company.id}`])

    await user.click(screen.getByRole('link', { name: '모든 공고', current: false }))
    const [link] = await main().findAllByRole('link', { name: '가온헬스' })
    expect(link).toHaveAttribute('href', `/companies/${company.id}`)
  })
})
