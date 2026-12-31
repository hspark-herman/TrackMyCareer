import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addInterview, addJob, db, problem, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { dateTime, day, timestamp } from '@/test/time'

const main = () => within(screen.getByRole('main'))
const filters = () => within(screen.getByRole('group', { name: '면접 필터' }))
const filter = (name: RegExp) => filters().getByRole('button', { name })
const counts = () => filters().getAllByRole('button').map((button) => button.textContent)
const nextInterview = () => screen.findByRole('region', { name: '다음 면접' })

/** The days of the list with the titles of their interviews. */
const days = () =>
  main()
    .getAllByRole('heading', { level: 2 })
    .map((heading) => ({ day: heading.textContent, list: heading.closest('section')?.querySelector('ul') }))
    .filter(({ list }) => list)
    .map(({ day, list }) => [day, ...within(list!).getAllByRole('link').map((link) => link.textContent)])

function addInterviews() {
  const dodam = addJob({ jobTitle: '백엔드 개발자', team: '결제·정산' })
  const saerom = addJob({ jobTitle: '서버 개발자', company: addCompany('새롬모빌리티') })
  addInterview(dodam, dateTime(1, '14:05'), {
    title: '기술 면접 2차',
    place: 'https://meet.google.com/abc',
    interviewers: [
      { name: '김서연', role: '개발 리드' },
      { name: '장하늘', role: null },
    ],
  })
  addInterview(saerom, dateTime(1, '16:00'), { title: '전화 면접', type: 'RECRUITER_CALL', format: 'PHONE', durationMinutes: 30 })
  addInterview(saerom, dateTime(7, '10:30'), { title: '2차 면접', type: 'SYSTEM_DESIGN', format: 'ON_SITE' })
  addInterview(dodam, dateTime(0, '09:00'), { title: '오늘 끝난 면접' })
  addInterview(dodam, dateTime(-8, '10:00'), { title: '1차 면접', result: 'PASSED' })
  addInterview(saerom, dateTime(-7, '11:00'), { title: '과제 면접', result: 'FAILED' })
  return { dodam, saerom }
}

describe('InterviewsPage', () => {
  it('opens from the top bar with the next interview on top', async () => {
    const { dodam } = addInterviews()
    const user = renderApp('/')

    await user.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('link', { name: '면접' }))

    const next = await nextInterview()
    expect(next).toHaveTextContent('다음 면접 · 1일 4시간 5분 뒤14:05내일 · 60분')
    expect(next).toHaveTextContent('도담페이백엔드 개발자결제·정산기술 면접 2차')
    expect(next).toHaveTextContent('김서연 (개발 리드), 장하늘· Google Meet')
    expect(within(next).getByRole('link', { name: '기술 면접 2차' })).toHaveAttribute('href', `/jobs/${dodam.id}?tab=interviews`)
    expect(within(next).getByRole('link', { name: '회의 참여' })).toHaveAttribute('href', 'https://meet.google.com/abc')
    expect(within(next).getByRole('link', { name: '준비 내용 보기' })).toHaveAttribute('href', `/jobs/${dodam.id}?tab=notes`)
    expect(main().getByText('예정 3건 · 지금까지 완료 3건')).toBeInTheDocument()
    expect(main().getByRole('link', { name: '면접 일정 추가' })).toHaveAttribute('href', '/interviews/new')
  })

  it('offers to join only when there is a link', async () => {
    addInterview(addJob(), dateTime(1), { place: '링크는 메일로 온다' })
    renderApp('/interviews')

    expect(within(await nextInterview()).queryByRole('link', { name: '회의 참여' })).not.toBeInTheDocument()
  })

  it('groups the interviews by day, and the past ones start with the latest', async () => {
    addInterviews()
    const user = renderApp('/interviews')

    await nextInterview()
    expect(counts()).toEqual(['예정 3', '지난 면접 3', '전체 6'])
    expect(filter(/^예정/)).toHaveAttribute('aria-pressed', 'true')
    expect(days()).toEqual([
      ['내일 · 12월 31일 (목)', '기술 면접 2차', '전화 면접'],
      ['1월 6일 (수)', '2차 면접'],
    ])
    const [first, second] = main().getAllByRole('listitem')
    expect(first).toHaveTextContent('14:0560분')
    expect(first).toHaveTextContent('내일도담페이 - 백엔드 개발자결제·정산Google Meet')
    expect(first).toHaveTextContent('김서연 외 1명개발 리드')
    expect(second).toHaveTextContent('16:0030분서전화 면접내일새롬모빌리티 - 서버 개발자전화')

    await user.click(filter(/^지난/))
    expect(days()).toEqual([
      ['오늘 · 12월 30일 (수)', '오늘 끝난 면접'],
      ['12월 23일 (수)', '과제 면접'],
      ['12월 22일 (화)', '1차 면접'],
    ])
    expect(main().getAllByRole('listitem').map((row) => /결과 대기|통과|탈락/.exec(row.textContent ?? '')?.[0])).toEqual([
      '결과 대기',
      '탈락',
      '통과',
    ])
    expect(currentUrl()).toBe('/interviews?filter=past')

    await user.click(filter(/^전체/))
    expect(days().map(([name]) => name)).toEqual([
      '내일 · 12월 31일 (목)',
      '1월 6일 (수)',
      '오늘 · 12월 30일 (수)',
      '12월 23일 (수)',
      '12월 22일 (화)',
    ])
  })

  it('says the year when the day is far away', async () => {
    addInterview(addJob(), dateTime(-300), { title: '오래된 면접' })
    renderApp('/interviews?filter=past')

    expect(await screen.findByRole('heading', { name: '2026년 3월 5일 (목)' })).toBeInTheDocument()
  })

  it.each([
    ['회사', '새롬'],
    ['유형', '시스템 설계'],
    ['제목', '2차 면접'],
  ])('finds interviews by %s', async (_, text) => {
    addInterviews()
    const user = renderApp('/interviews?filter=all')

    await user.type(await screen.findByRole('searchbox', { name: '면접 검색' }), text)
    await waitFor(() => expect(currentUrl()).toContain('search='))
    // The list follows the URL a moment later.
    await waitFor(() => expect(days().flat()).not.toContain('1차 면접'))
    expect(days().flat()).toContain('2차 면접')
  })

  it.each(['결제·정산', '장하늘'])('finds interviews by the area of work or the interviewer: %s', async (text) => {
    addInterviews()
    renderApp(`/interviews?search=${encodeURIComponent(text)}`)

    await nextInterview()
    expect(days().flat()).toEqual(['내일 · 12월 31일 (목)', '기술 면접 2차'])
  })

  it('says when nothing matches, and clears the search', async () => {
    addInterviews()
    const user = renderApp('/interviews?search=1차')

    expect(await screen.findByRole('heading', { name: "'1차'와 맞는 면접이 없습니다" })).toBeInTheDocument()
    expect(counts()).toEqual(['예정 0', '지난 면접 1', '전체 1'])
    await user.click(screen.getByRole('button', { name: '검색어 지우기' }))

    expect(days()).toHaveLength(2)
    expect(screen.getByRole('searchbox', { name: '면접 검색' })).toHaveValue('')
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('leads to the past interviews when none is planned', async () => {
    addInterview(addJob(), dateTime(-3), { title: '1차 면접' })
    const user = renderApp('/interviews')

    expect(await screen.findByRole('heading', { name: '예정된 면접이 없습니다' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '다음 면접' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '지난 면접 보기' }))
    expect(days().flat()).toContain('1차 면접')
  })

  it('invites to add the first interview, and leaves out those of archived jobs', async () => {
    addInterview(addJob({ archivedAt: timestamp(-1) }), dateTime(1))
    renderApp('/interviews')

    expect(await screen.findByRole('heading', { name: '아직 등록한 면접이 없습니다' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '면접 필터' })).not.toBeInTheDocument()
  })

  it('edits and deletes an interview from its menu', async () => {
    addInterviews()
    const user = renderApp('/interviews')

    await nextInterview()
    const openMenu = () => user.click(screen.getByRole('button', { name: '1월 6일 새롬모빌리티 면접 메뉴' }))
    await openMenu()
    const { id } = db.interviews.find(({ title }) => title === '2차 면접')!
    expect(screen.getByRole('menuitem', { name: '수정' })).toHaveAttribute('href', `/interviews/${id}/edit`)

    await user.click(screen.getByRole('menuitem', { name: '삭제' }))
    const dialog = await screen.findByRole('alertdialog', { name: '이 면접을 삭제할까요?' })
    expect(dialog).toHaveTextContent('1월 6일 2차 면접 기록이 삭제됩니다.')
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(counts()).toEqual(['예정 2', '지난 면접 3', '전체 5'])
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('shows the reason for a failure and loads again on retry', async () => {
    addInterviews()
    server.use(http.get('/api/interviews', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
    const user = renderApp('/interviews')

    await user.click(await screen.findByRole('button', { name: '다시 시도' }))
    expect(await nextInterview()).toBeInTheDocument()
  })
})

it('leads to the calendar file in the settings', async () => {
  const user = renderApp('/interviews')

  await user.click(await screen.findByRole('link', { name: '캘린더 파일' }))

  expect(await screen.findByRole('region', { name: '캘린더' })).toBeInTheDocument()
})

describe('the calendar of the InterviewsPage', () => {
  const cell = (text: string) => screen.getByRole('link', { name: text }).closest('td')

  it('shows a month with the filtered interviews', async () => {
    const { saerom } = addInterviews()
    const user = renderApp('/interviews')

    await nextInterview()
    await user.click(screen.getByRole('button', { name: '캘린더' }))

    expect(screen.getByRole('heading', { name: '2026년 12월' })).toBeInTheDocument()
    expect(currentUrl()).toBe('/interviews?view=calendar')
    expect(cell('14:05 도담페이')).toHaveTextContent('3114:05 도담페이16:00 새롬모빌리티')
    expect(screen.getByRole('link', { name: '16:00 새롬모빌리티' })).toHaveAttribute('href', `/jobs/${saerom.id}?tab=interviews`)
    expect(screen.getByRole('link', { name: '16:00 새롬모빌리티' })).toHaveAttribute('title', '16:00 새롬모빌리티 서버 개발자 전화 면접')
    expect(screen.queryByRole('link', { name: '11:00 새롬모빌리티' })).not.toBeInTheDocument()
    expect(screen.getByRole('table').querySelector('[aria-current="date"]')).toHaveTextContent(/^30$/)

    await user.click(filter(/^전체/))
    expect(cell('11:00 새롬모빌리티')).toHaveTextContent('2311:00 새롬모빌리티')
  })

  it('shows the interviews of a day in the order of their time', async () => {
    const job = addJob()
    addInterview(job, dateTime(-2, '15:00'))
    addInterview(job, dateTime(-2, '09:30'))
    renderApp('/interviews?view=calendar&filter=past')

    await screen.findByRole('table')
    expect(cell('09:30 도담페이')).toHaveTextContent('2809:30 도담페이15:00 도담페이')
  })

  it('goes from month to month, across the year', async () => {
    addInterviews()
    const user = renderApp('/interviews?view=calendar')

    await user.click(await screen.findByRole('button', { name: '다음 달' }))
    expect(screen.getByRole('heading', { name: '2027년 1월' })).toBeInTheDocument()
    expect(currentUrl()).toBe(`/interviews?view=calendar&month=${day(9).slice(0, 7)}`)
    expect(cell('10:30 새롬모빌리티')).toHaveTextContent(/^6/)
    // January 2027 starts on a Friday and ends on a Sunday.
    expect(screen.getAllByRole('row')).toHaveLength(7)

    await user.click(screen.getByRole('button', { name: '이전 달' }))
    expect(currentUrl()).toBe('/interviews?view=calendar')
  })

  it('stays when nothing matches', async () => {
    addInterviews()
    renderApp('/interviews?view=calendar&search=없는+말')

    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(counts()).toEqual(['예정 0', '지난 면접 0', '전체 0'])
  })
})

describe('the interview form opened from the InterviewsPage', () => {
  it('goes back there', async () => {
    addJob()
    renderApp('/interviews/new')

    expect(await screen.findByRole('link', { name: '취소' })).toHaveAttribute('href', '/interviews')
    const breadcrumb = within(screen.getByRole('navigation', { name: /경로|위치/ }))
    expect(breadcrumb.getByRole('link', { name: '면접' })).toHaveAttribute('href', '/interviews')
  })
})
