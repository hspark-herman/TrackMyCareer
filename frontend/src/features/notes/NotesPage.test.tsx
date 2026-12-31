import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addJob, addNote, problem, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { timestamp } from '@/test/time'

const main = () => within(screen.getByRole('main'))
const rows = () => within(main().getByRole('region', { name: '메모 목록' })).findAllByRole('listitem')
const texts = () => main().getAllByRole('listitem').flatMap((row) => within(row).queryAllByRole('link')).map((link) => link.textContent)

function addNotes() {
  const dodam = addJob({ jobTitle: '백엔드 개발자', company: addCompany('도담페이') })
  const gaon = addJob({ jobTitle: '데이터 엔지니어', company: addCompany('가온헬스') })
  const archived = addJob({ company: addCompany('라온마켓'), archivedAt: timestamp(-1) })
  addNote(gaon, '재택 일수 확인하기', timestamp(-8))
  addNote(dodam, '팀은 6명', timestamp(-4))
  addNote(dodam, '격리 수준\n복습하기', timestamp(-1))
  addNote(archived, '숨긴 메모', timestamp(0))
  return { dodam, gaon }
}

describe('NotesPage', () => {
  it('opens from the top bar with the notes of every job, newest first', async () => {
    const { dodam } = addNotes()
    const user = renderApp('/')

    await user.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('link', { name: '메모' }))

    expect(await main().findByRole('heading', { level: 1, name: '메모' })).toBeInTheDocument()
    await main().findByText('재택 일수 확인하기')
    const [first, ...others] = await rows()
    expect(first).toHaveTextContent('격리 수준 복습하기백엔드 개발자 · 도담페이어제12월 29일 (화)')
    expect(others[0]).toHaveTextContent('팀은 6명백엔드 개발자 · 도담페이4일 전12월 26일 (토)')
    expect(others[1]).toHaveTextContent('재택 일수 확인하기데이터 엔지니어 · 가온헬스')
    expect(others).toHaveLength(2)
    expect(main().getByText('3건 중 1–3')).toBeInTheDocument()

    await user.click(within(first).getByRole('link'))
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/${dodam.id}?tab=notes`))
  })

  it('sorts by age and by company', async () => {
    addNotes()
    const user = renderApp('/notes')
    await main().findByText('팀은 6명')

    await selectOption(user, main().getByRole('combobox', { name: '정렬 기준' }), '오래된순')
    expect(texts()).toEqual(['재택 일수 확인하기', '팀은 6명', '격리 수준\n복습하기'])
    expect(currentUrl()).toBe('/notes?sort=oldest')
    await selectOption(user, main().getByRole('combobox', { name: '정렬 기준' }), '회사명순')
    // The notes of one company start with the newest.
    expect(texts()).toEqual(['재택 일수 확인하기', '격리 수준\n복습하기', '팀은 6명'])
  })

  it('shows 10 per page, and starts over when the order changes', async () => {
    const job = addJob()
    for (let number = 1; number <= 12; number++) addNote(job, `메모 ${number}`, timestamp(-number))
    const user = renderApp('/notes')
    await main().findByText('메모 1')
    expect(texts()).toHaveLength(10)

    await user.click(main().getByRole('button', { name: '2페이지' }))
    await waitFor(() => expect(currentUrl()).toBe('/notes?page=2'))
    expect(main().getByText('메모 12')).toBeInTheDocument()
    expect(main().getByText('12건 중 11–12')).toBeInTheDocument()

    await selectOption(user, main().getByRole('combobox', { name: '정렬 기준' }), '오래된순')
    expect(currentUrl()).toBe('/notes?sort=oldest')
  })

  it('shows the last page when the address asks for a later one', async () => {
    addNotes()
    renderApp('/notes?page=9')

    expect(await main().findByText('3건 중 1–3')).toBeInTheDocument()
  })

  it('says when there are no notes', async () => {
    renderApp('/notes')

    expect(await main().findByRole('heading', { name: '아직 메모가 없습니다' })).toBeInTheDocument()
    expect(main().queryByRole('combobox', { name: '정렬 기준' })).not.toBeInTheDocument()
  })

  it('offers to try again after an error', async () => {
    addNotes()
    server.use(http.get('/api/notes', () => problem(500, '서버 오류입니다.'), { once: true }))
    const user = renderApp('/notes')

    await user.click(await main().findByRole('button', { name: '다시 시도' }))
    expect(await main().findByText('팀은 6명')).toBeInTheDocument()
  })
})
