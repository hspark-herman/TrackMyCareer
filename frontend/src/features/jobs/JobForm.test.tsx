import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { addCompany, addJob, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectDate } from '@/test/selectDate'
import { selectOption } from '@/test/selectOption'
import { dateTime, day } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const status = (name: string) => within(screen.getByRole('group', { name: '상태' })).getByRole('button', { name })
/** Both the add and the edit page have one of these. */
const save = () => screen.getByRole('button', { name: /^(공고 저장|변경 저장|다시 저장)$/ })

describe('adding a job', () => {
  it('saves what was filled in, sends null for the rest, and opens the job', async () => {
    const company = addCompany('도담페이')
    const user = renderApp('/jobs/new')

    await user.type(field(/^공고 제목/), '백엔드 개발자')
    await selectOption(user, field(/^회사/), '도담페이')
    await user.click(status('지원 완료'))
    await selectDate(user, field(/^마감일/), day(3))
    expect(field(/^담당 업무/)).toHaveAccessibleDescription('면접 일정에 함께 표시됩니다.')
    await user.type(field(/^담당 업무/), '결제·정산')
    await user.type(field('연봉 최소'), '55000000')
    expect(field('연봉 최소')).toHaveValue('55,000,000')
    await selectOption(user, field(/^근무 형태/), '원격')
    await selectOption(user, field('출처'), '원티드')
    await user.type(field(/^근무지/), '   ')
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
        appliedDate: day(0),
        deadline: `${day(3)}T23:59`,
        coverLetter: null,
        resumeVersion: null,
        source: '원티드',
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

    await user.type(field(/^공고 URL/), 'https://example.com/jobs/1')

    const link = await screen.findByRole('link', { name: '기존 공고 보기' })
    expect(link).toHaveAttribute('href', `/jobs/${existing.id}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(save()).toBeEnabled()

    await user.type(field(/^공고 URL/), '2')
    expect(screen.queryByText(/이미 등록된 URL입니다/)).not.toBeInTheDocument()
  })
})

describe('the job form', () => {
  it('offers withdrawing only for a job that exists', async () => {
    const job = addJob()
    renderApp(`/jobs/${job.id}/edit`)
    expect(await screen.findByRole('button', { name: '지원 취소' })).toBeInTheDocument()

    cleanup()
    renderApp('/jobs/new')
    expect(status('불합격')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '지원 취소' })).not.toBeInTheDocument()
  })

  it('fills in today when a job is marked as applied, but keeps a date that is there', async () => {
    const job = addJob({ appliedDate: day(-5) })
    const user = renderApp(`/jobs/${job.id}/edit`)
    await user.click(await screen.findByRole('button', { name: '지원 완료' }))
    expect(field('지원일')).toHaveTextContent('2026년 12월 25일')

    cleanup()
    renderApp('/jobs/new')
    expect(screen.getByText('지원한 뒤에 입력하세요.')).toBeInTheDocument()
    await user.click(status('지원 완료'))
    expect(field('지원일')).toHaveTextContent('2026년 12월 30일')
    expect(field('지원일')).toHaveAccessibleDescription('12월 30일 (수) · 오늘')
  })

  it('repeats the deadline and the salary in words', async () => {
    const job = addJob({ deadline: dateTime(9, '18:00') })
    const user = renderApp(`/jobs/${job.id}/edit`)

    expect(await screen.findByText('1월 8일 (금) 18:00 · 9일 뒤')).toBeInTheDocument()
    expect(screen.getByText('공고에 없으면 비워 두세요.')).toBeInTheDocument()
    await user.type(field('연봉 최소'), '55000000')
    await user.type(field('연봉 최대'), '65000000')
    expect(screen.getByText('연 5,500만~6,500만 원')).toBeInTheDocument()
  })

  it('counts the other jobs of the selected company', async () => {
    const company = addCompany('도담페이')
    addCompany('가온헬스')
    addJob({ company })
    const job = addJob({ company })
    const user = renderApp(`/jobs/${job.id}/edit`)

    expect(await screen.findByText('이 회사의 다른 공고 1건을 관리 중')).toBeInTheDocument()
    await selectOption(user, field(/^회사/), '가온헬스')
    expect(screen.getByText('이 회사의 첫 공고')).toBeInTheDocument()
  })

  it('keeps a source that is not in the list', async () => {
    const job = addJob({ source: '링크드인 DM' })
    const user = renderApp(`/jobs/${job.id}/edit`)

    await waitFor(() => expect(field('출처')).toHaveTextContent('링크드인 DM'))
    await selectOption(user, field('출처'), '선택 안 함')
    await selectOption(user, field('출처'), '링크드인 DM')
    await user.click(save())

    await screen.findByRole('link', { name: '수정' })
    expect(requestsTo('PUT', `/api/jobs/${job.id}`)[0].body).toMatchObject({ source: '링크드인 DM' })
  })

  it('says where the page is, and leads back', async () => {
    const job = addJob()
    renderApp(`/jobs/${job.id}/edit`)

    const path = within(await screen.findByRole('navigation', { name: '현재 위치' }))
    expect(path.getByRole('link', { name: '모든 공고' })).toHaveAttribute('href', '/jobs')
    expect(path.getByRole('link', { name: '백엔드 개발자' })).toHaveAttribute('href', `/jobs/${job.id}`)
    expect(path.getByText('공고 수정')).toHaveAttribute('aria-current', 'page')
  })
})

describe('when saving the job form fails', () => {
  /** Nothing reaches the server, so the browser has to keep the input. */
  const disconnect = () =>
    server.use(...['/api/jobs', '/api/drafts'].map((path) => http.post(path, () => HttpResponse.error())))
  const reconnect = () => server.resetHandlers()
  const keptNotice = () => screen.queryByRole('region', { name: '저장하지 못한 내용이 있습니다' })

  async function failToSave() {
    addCompany('도담페이')
    disconnect()
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버 개발자')
    await selectOption(user, field(/^회사/), '도담페이')
    await user.click(save())
    await screen.findByRole('alert')
    return user
  }

  it('lists the fields to correct, leads to them, and drops the corrected ones', async () => {
    server.use(
      http.post('/api/jobs', () =>
        problem(400, '입력값을 확인해 주세요.', {
          salaryMax: '최대 연봉은 최소 연봉보다 적을 수 없습니다.',
          jobTitle: '공고 제목을 입력해 주세요.',
        }),
      ),
    )
    const user = renderApp('/jobs/new')
    await user.click(save())

    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('저장하지 못했습니다. 2개 항목을 확인하세요.')
    // In the order of the form, not of the answer.
    expect(within(summary).getAllByRole('button').map((button) => button.textContent)).toEqual(['공고 제목', '연봉 최대'])
    await user.click(within(summary).getByRole('button', { name: '연봉 최대' }))
    expect(field('연봉 최대')).toHaveFocus()

    // The two amounts are checked together, so changing either one can correct it.
    await user.type(field('연봉 최소'), '1')
    expect(summary).toHaveTextContent('1개 항목을 확인하세요.')
    await user.type(field(/^공고 제목/), 'a')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // The input itself was wrong, so there is nothing to keep.
    expect(localStorage).toHaveLength(0)
  })

  it('says why, and saves on the next try', async () => {
    const user = await failToSave()

    expect(screen.getByRole('alert')).toHaveTextContent(
      '공고를 저장하지 못했습니다. 서버에 연결할 수 없습니다. 입력한 내용은 이 브라우저에 보관했으니, 서버를 켠 뒤 다시 저장하세요.',
    )
    expect(screen.getByText('브라우저에 보관됨 · 방금 전')).toBeInTheDocument()

    reconnect()
    await user.click(screen.getByRole('button', { name: '다시 저장' }))
    expect(await screen.findByRole('heading', { level: 1, name: '서버 개발자' })).toBeInTheDocument()
    expect(localStorage).toHaveLength(0)
  })

  it('brings the input back when the form is opened again', async () => {
    const user = await failToSave()
    // Changes after the failure are kept too.
    await user.type(field(/^담당 업무/), '결제')

    cleanup()
    reconnect()
    renderApp('/jobs/new')
    expect(field(/^공고 제목/)).toHaveValue('')
    expect(keptNotice()).toHaveTextContent('12월 30일 (수) 10:00')
    await user.click(screen.getByRole('button', { name: '이어서 작성' }))

    expect(keptNotice()).not.toBeInTheDocument()
    expect(field(/^공고 제목/)).toHaveValue('서버 개발자')
    expect(field(/^담당 업무/)).toHaveValue('결제')
    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('도담페이'))
    await user.click(save())
    await screen.findByRole('heading', { level: 1, name: '서버 개발자' })
    expect(localStorage).toHaveLength(0)
  })

  it('throws the input away when asked to', async () => {
    const user = await failToSave()
    cleanup()
    renderApp('/jobs/new')
    await user.click(screen.getByRole('button', { name: '버리기' }))

    expect(keptNotice()).not.toBeInTheDocument()
    expect(localStorage).toHaveLength(0)
  })

  it('throws the input away when leaving without saving', async () => {
    const user = await failToSave()
    await user.click(screen.getByRole('link', { name: '취소' }))
    await user.click(await screen.findByRole('button', { name: '저장 안 함' }))

    await waitFor(() => expect(currentUrl()).toBe('/jobs'))
    expect(localStorage).toHaveLength(0)
  })

  it('leaves the kept input alone while another job is added', async () => {
    const user = await failToSave()
    cleanup()
    reconnect()
    renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '다른 공고')
    await selectOption(user, field(/^회사/), '도담페이')
    await user.click(save())
    await screen.findByRole('heading', { level: 1, name: '다른 공고' })

    cleanup()
    renderApp('/jobs/new')
    expect(keptNotice()).toBeInTheDocument()
  })

  it('keeps the input of each job apart', async () => {
    const [job, other] = [addJob(), addJob()]
    server.use(http.put('/api/jobs/:id', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp(`/jobs/${job.id}/edit`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다. 입력한 내용은 이 브라우저에 보관했습니다.')

    for (const [path, isKept] of [['/jobs/new', false], [`/jobs/${other.id}/edit`, false], [`/jobs/${job.id}/edit`, true]] as const) {
      cleanup()
      renderApp(path)
      await screen.findByLabelText(/^공고 제목/)
      expect(keptNotice() !== null).toBe(isKept)
    }
  })

  it('offers nothing when the changes were taken back', async () => {
    const job = addJob()
    server.use(http.put('/api/jobs/:id', () => HttpResponse.error()))
    const user = renderApp(`/jobs/${job.id}/edit`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    await user.click(save())
    await screen.findByRole('alert')
    await user.type(field(/^공고 제목/), '{Backspace}')

    cleanup()
    renderApp(`/jobs/${job.id}/edit`)
    await screen.findByLabelText(/^공고 제목/)
    expect(keptNotice()).not.toBeInTheDocument()
  })

  it('does not claim to keep the input when the browser cannot', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    try {
      await failToSave()
      expect(screen.getByRole('alert')).toHaveTextContent('이 창을 닫으면 입력한 내용이 사라집니다.')
      expect(screen.queryByText(/브라우저에 보관/)).not.toBeInTheDocument()
    } finally {
      setItem.mockRestore()
    }
  })

  it('ignores kept input that it cannot read', async () => {
    localStorage.setItem('unsavedJob.new', '{"values":{"jobTitle":5}')
    renderApp('/jobs/new')
    expect(field(/^공고 제목/)).toHaveValue('')
    expect(keptNotice()).not.toBeInTheDocument()
  })
})

describe('leaving the job form', () => {
  const dialog = () => screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' })

  async function change() {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}/edit`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    return { job, user }
  }

  it('asks nothing when nothing changed, or when a change was taken back', async () => {
    const { job, user } = await change()
    expect(screen.getByText('저장하지 않은 변경이 있습니다')).toBeInTheDocument()
    await user.type(field(/^공고 제목/), '{Backspace}')
    expect(screen.getByText('모든 변경이 저장되어 있습니다')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: '취소' }))
    expect(await screen.findByRole('link', { name: '수정' })).toBeInTheDocument()
    expect(currentUrl()).toBe(`/jobs/${job.id}`)
  })

  it('stays with the changes', async () => {
    const { job, user } = await change()

    await user.click(screen.getByRole('link', { name: '취소' }))
    expect(await dialog()).toHaveTextContent('도담페이 백엔드 개발자! 공고에 저장하지 않은 변경이 있습니다.')
    await user.click(screen.getByRole('button', { name: '계속 수정' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(currentUrl()).toBe(`/jobs/${job.id}/edit`)
    expect(field(/^공고 제목/)).toHaveValue('백엔드 개발자!')
  })

  it('leaves without saving, to where the link leads', async () => {
    const { job, user } = await change()

    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await dialog()
    await user.click(screen.getByRole('button', { name: '저장 안 함' }))

    await waitFor(() => expect(currentUrl()).toBe('/'))
    expect(job.jobTitle).toBe('백엔드 개발자')
  })

  it('saves and leaves, to where the link leads', async () => {
    const { job, user } = await change()

    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await dialog()
    await user.click(screen.getByRole('button', { name: '저장하고 나가기' }))

    await waitFor(() => expect(currentUrl()).toBe('/'))
    expect(job.jobTitle).toBe('백엔드 개발자!')
  })

  it('stays when saving fails, and shows what is wrong', async () => {
    const { job, user } = await change()
    server.use(http.put('/api/jobs/:id', () => problem(400, '입력값을 확인해 주세요.', { jobTitle: '공고 제목이 너무 깁니다.' })))

    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await dialog()
    await user.click(screen.getByRole('button', { name: '저장하고 나가기' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(field(/^공고 제목/)).toHaveAccessibleDescription('공고 제목이 너무 깁니다.')
    await waitFor(() => expect(field(/^공고 제목/)).toHaveFocus())
    expect(currentUrl()).toBe(`/jobs/${job.id}/edit`)
  })

  it('asks when going back in the browser', async () => {
    const job = addJob()
    const user = renderApp(`/jobs/${job.id}`)
    await user.click(await screen.findByRole('link', { name: '수정' }))
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')

    window.history.back()

    await dialog()
    await user.click(screen.getByRole('button', { name: '저장 안 함' }))
    expect(await screen.findByRole('link', { name: '수정' })).toBeInTheDocument()
  })

  it('warns before the tab is closed, but only with changes', async () => {
    const closes = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
    renderApp('/jobs/new?url=https://example.com/jobs/1')
    const user = userEvent.setup()
    // The URL came from the dashboard and was not typed here.
    expect(closes()).toBe(true)
    await user.type(field(/^공고 제목/), 'a')
    expect(closes()).toBe(false)
  })
})

describe('writing the job description', () => {
  const text = () => field('공고 내용') as HTMLTextAreaElement
  const format = (name: string) => within(screen.getByRole('toolbar', { name: '서식' })).getByRole('button', { name })

  it('formats the selected text', async () => {
    const user = renderApp('/jobs/new')
    await user.type(text(), 'Java 필수')

    text().setSelectionRange(0, 4)
    await user.click(format('굵게'))
    expect(text()).toHaveValue('**Java** 필수')
    // The same words stay selected, so that a second format can follow.
    expect(text()).toHaveFocus()
    expect(text().value.slice(text().selectionStart, text().selectionEnd)).toBe('Java')
    await user.click(format('기울임'))
    expect(text()).toHaveValue('***Java*** 필수')
  })

  it('formats every selected line as a list', async () => {
    const user = renderApp('/jobs/new')
    await user.type(text(), '업무{Enter}API 개발{Enter}운영')

    text().setSelectionRange(5, text().value.length)
    await user.click(format('글머리 목록'))
    expect(text()).toHaveValue('업무\n- API 개발\n- 운영')

    text().setSelectionRange(0, 0)
    await user.click(format('제목'))
    expect(text()).toHaveValue('## 업무\n- API 개발\n- 운영')
  })

  it('numbers lines and adds a link', async () => {
    const user = renderApp('/jobs/new')
    await user.type(text(), 'a{Enter}b')
    text().setSelectionRange(0, 3)
    await user.click(format('번호 목록'))
    expect(text()).toHaveValue('1. a\n2. b')

    text().setSelectionRange(3, 4)
    await user.click(format('링크'))
    expect(text()).toHaveValue('1. [a](https://)\n2. b')
  })

  it('previews the text and counts its characters', async () => {
    const user = renderApp('/jobs/new')
    await user.type(text(), '## 담당 업무{Enter}- API **개발**')
    expect(screen.getByText('21자')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '미리보기' }))
    expect(screen.getByRole('heading', { name: '담당 업무' })).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent('API 개발')
    expect(format('굵게')).toBeDisabled()

    await user.click(screen.getByRole('button', { name: '작성' }))
    expect(text()).toHaveValue('## 담당 업무\n- API **개발**')
  })
})

describe('adding a job from a company', () => {
  it('starts with the company selected', async () => {
    addCompany('가온헬스')
    const company = addCompany('도담페이')
    renderApp(`/jobs/new?companyId=${company.id}`)

    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('도담페이'))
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
    expect(status('면접 진행')).toHaveAttribute('aria-pressed', 'true')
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

    const deadline = await screen.findByRole('button', { name: /^마감일.* 2026년 12월 29일$/ })
    expect(field('지원일')).toHaveTextContent('2026년 12월 25일')

    await user.click(deadline)
    await user.click(await screen.findByRole('button', { name: '날짜 지우기' }))
    expect(field(/^마감일/)).toHaveTextContent('날짜 선택')
    expect(field('마감 시간')).toBeDisabled()
    await user.click(save())

    await screen.findByRole('heading', { level: 1 })
    expect(requestsTo('PUT', `/api/jobs/${job.id}`)[0].body).toMatchObject({ deadline: null, appliedDate: day(-5) })
  })

  it('keeps a date that is picked again', async () => {
    const job = addJob({ deadline: dateTime(2) })
    const user = renderApp(`/jobs/${job.id}/edit`)

    await selectDate(user, await screen.findByLabelText(/^마감일/), day(2))

    expect(field(/^마감일/)).toHaveTextContent('2027년 1월 1일')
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
