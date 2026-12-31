import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { addCompany, addDraft, addJob, db, problem, requestsTo, server } from '@/test/fakeApi'
import { currentUrl, renderApp } from '@/test/renderApp'
import { selectOption } from '@/test/selectOption'
import { timestamp } from '@/test/time'

const field = (name: string | RegExp) => screen.getByLabelText(name)
const button = (name: string) => screen.getByRole('button', { name })
/** Saving waits until typing has stopped for a second. */
const autosaved = () => screen.findByText('자동 저장됨 · 방금 전', undefined, { timeout: 3000 })
const failDrafts = () =>
  server.use(
    http.post('/api/drafts', () => HttpResponse.error()),
    http.put('/api/drafts/:id', () => HttpResponse.error()),
  )

describe('saving a new job as a draft', () => {
  it('saves while typing, always the same draft, and puts it in the address', async () => {
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버')
    expect(requestsTo('POST', '/api/drafts')).toEqual([])
    await autosaved()

    expect(db.drafts).toHaveLength(1)
    const [{ id }] = db.drafts
    expect(db.drafts[0]).toMatchObject({ kind: 'JOB', content: { jobTitle: '서버' } })
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/new?draft=${id}`))
    // The form is still the same one.
    expect(field(/^공고 제목/)).toHaveFocus()

    await user.type(field(/^공고 제목/), ' 개발자')
    await waitFor(() => expect(db.drafts[0].content).toMatchObject({ jobTitle: '서버 개발자' }), { timeout: 3000 })
    expect(requestsTo('POST', '/api/drafts')).toHaveLength(1)
    expect(db.drafts.map((draft) => draft.id)).toEqual([id])
  })

  it('does not save a form that was only opened', async () => {
    const company = addCompany('도담페이')
    const user = renderApp(`/jobs/new?companyId=${company.id}`)
    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('도담페이'))

    await user.click(screen.getByRole('link', { name: '취소' }))

    await waitFor(() => expect(currentUrl()).toBe('/jobs'))
    expect(db.drafts).toEqual([])
  })

  it('saves at once with the button, and leads to the list', async () => {
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버')
    await user.click(button('임시 저장'))

    expect(await screen.findByText('임시 저장했습니다 · 방금 전')).toBeInTheDocument()
    expect(db.drafts).toHaveLength(1)
    await user.click(screen.getByRole('link', { name: '임시 저장 목록 보기' }))
    expect(await screen.findByRole('link', { name: '서버' })).toBeInTheDocument()
    expect(currentUrl()).toBe('/jobs?drafts=true')
  })

  it('leaves without a question, with the last changes saved', async () => {
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버 개발자')
    await user.click(screen.getByRole('link', { name: '취소' }))

    await waitFor(() => expect(currentUrl()).toBe('/jobs'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(db.drafts).toMatchObject([{ content: { jobTitle: '서버 개발자' } }])
    // The form behind this page must not change the address anymore.
    expect(currentUrl()).toBe('/jobs')
  })

  it('goes on with a draft, and removes it when the job is saved', async () => {
    const company = addCompany('도담페이')
    const draft = addDraft('JOB', { jobTitle: '서버 개발자', companyId: String(company.id), salaryMin: '50,000,000' })
    addDraft('JOB', { jobTitle: '다른 초안' })
    const user = renderApp(`/jobs/new?draft=${draft.id}`)

    expect(await screen.findByLabelText(/^공고 제목/)).toHaveValue('서버 개발자')
    expect(field('연봉 최소')).toHaveValue('50,000,000')
    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('도담페이'))
    await user.type(field(/^공고 제목/), '!')
    await user.click(button('공고 저장'))

    expect(await screen.findByRole('heading', { level: 1, name: '서버 개발자!' })).toBeInTheDocument()
    expect(requestsTo('POST', '/api/jobs')[0].query.get('draftId')).toBe(String(draft.id))
    expect(db.drafts).toMatchObject([{ content: { jobTitle: '다른 초안' } }])
  })

  it('does not bring the draft back when the job is saved during an autosave', async () => {
    addCompany('도담페이')
    let answer = () => {}
    const isAnswered = new Promise<void>((resolve) => (answer = resolve))
    server.use(
      http.post('/api/drafts', async ({ request }) => {
        await isAnswered
        const { content } = (await request.json()) as { content: object }
        return HttpResponse.json(addDraft('JOB', content), { status: 201 })
      }),
    )
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버 개발자')
    await selectOption(user, field(/^회사/), '도담페이')
    await user.click(button('임시 저장'))
    await user.click(button('공고 저장'))
    expect(requestsTo('POST', '/api/jobs')).toEqual([])
    answer()

    expect(await screen.findByRole('heading', { level: 1, name: '서버 개발자' })).toBeInTheDocument()
    expect(db.drafts).toEqual([])
  })

  it('starts empty when a new job is added while a draft is open', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버 개발자' })
    const user = renderApp(`/jobs/new?draft=${draft.id}`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    await user.click(screen.getByRole('link', { name: '신규 공고' }))

    await waitFor(() => expect(screen.queryByLabelText(/^공고 제목/)).toHaveValue(''))
    expect(currentUrl()).toBe('/jobs/new')
    expect(db.drafts).toMatchObject([{ content: { jobTitle: '서버 개발자!' } }])
    window.history.back()
    await waitFor(() => expect(screen.queryByLabelText(/^공고 제목/)).toHaveValue('서버 개발자!'))
  })

  it('asks for a company again when that of the draft was deleted', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버 개발자', companyId: '77' })
    const user = renderApp(`/jobs/new?draft=${draft.id}`)
    await screen.findByLabelText(/^공고 제목/)
    await waitFor(() => expect(field(/^회사/)).toHaveTextContent('회사 선택'))
    let sent: unknown
    server.use(
      http.post('/api/jobs', async ({ request }) => {
        sent = await request.json()
        return problem(400, '입력값을 확인해 주세요.', { companyId: '회사를 선택해 주세요.' })
      }),
    )
    await user.click(button('공고 저장'))

    await waitFor(() => expect(field(/^회사/)).toHaveAccessibleDescription('회사를 선택해 주세요.'))
    expect(sent).toMatchObject({ companyId: null })
  })

  it.each(['999', 'x'])('says when there is no draft %s', async (id) => {
    renderApp(`/jobs/new?draft=${id}`)
    expect(await screen.findByRole('heading', { name: '임시 저장한 공고를 찾을 수 없습니다' })).toBeInTheDocument()
  })

  it('does not open the draft of an interview', async () => {
    const draft = addDraft('INTERVIEW', { title: '기술 면접' })
    renderApp(`/jobs/new?draft=${draft.id}`)
    expect(await screen.findByRole('heading', { name: '임시 저장한 공고를 찾을 수 없습니다' })).toBeInTheDocument()
  })

  it('makes a new draft when the open one was deleted elsewhere', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버' })
    const user = renderApp(`/jobs/new?draft=${draft.id}`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    db.drafts = []
    await user.click(button('임시 저장'))

    await screen.findByText('임시 저장했습니다 · 방금 전')
    expect(db.drafts).toMatchObject([{ content: { jobTitle: '서버!' } }])
    await waitFor(() => expect(currentUrl()).toBe(`/jobs/new?draft=${db.drafts[0].id}`))
  })
})

describe('when a draft cannot be saved', () => {
  it('keeps the input in the browser and asks before leaving', async () => {
    failDrafts()
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버')
    await user.click(button('임시 저장'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '임시 저장하지 못했습니다. 서버에 연결할 수 없습니다. 입력한 내용은 이 브라우저에 보관했으니',
    )
    expect(screen.getByText('브라우저에 보관됨 · 방금 전')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '취소' }))
    await user.click(
      within(await screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' })).getByRole('button', { name: '계속 수정' }),
    )
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    // Once the server is back, the browser no longer has to keep it.
    server.resetHandlers()
    await user.click(button('임시 저장'))
    await screen.findByText('임시 저장했습니다 · 방금 전')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(localStorage).toHaveLength(0)
    expect(db.drafts).toHaveLength(1)
  })

  it('offers the kept changes with the draft they belong to', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버' })
    failDrafts()
    const user = renderApp(`/jobs/new?draft=${draft.id}`)
    await user.type(await screen.findByLabelText(/^공고 제목/), ' 개발자')
    await user.click(button('임시 저장'))
    await screen.findByRole('alert')

    cleanup()
    server.resetHandlers()
    renderApp('/jobs/new')
    expect(screen.queryByRole('button', { name: '이어서 작성' })).not.toBeInTheDocument()

    cleanup()
    renderApp(`/jobs/new?draft=${draft.id}`)
    await user.click(await screen.findByRole('button', { name: '이어서 작성' }))
    expect(field(/^공고 제목/)).toHaveValue('서버 개발자')
    await autosaved()
    expect(db.drafts).toMatchObject([{ id: draft.id, content: { jobTitle: '서버 개발자' } }])
    expect(localStorage).toHaveLength(0)
  })

  it('does not overwrite input of an earlier visit before it was looked at', async () => {
    failDrafts()
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '예전')
    await user.click(button('임시 저장'))
    await screen.findByRole('alert')

    cleanup()
    renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '새')
    await user.click(button('임시 저장'))
    await screen.findByRole('alert')
    await user.click(button('이어서 작성'))
    expect(field(/^공고 제목/)).toHaveValue('예전')
  })

  it('throws only the unsaved changes away when leaving without saving', async () => {
    const draft = addDraft('JOB', { jobTitle: '서버' })
    failDrafts()
    const user = renderApp(`/jobs/new?draft=${draft.id}`)
    await user.type(await screen.findByLabelText(/^공고 제목/), '!')
    await user.click(screen.getByRole('link', { name: '대시보드' }))
    await user.click(await screen.findByRole('button', { name: '저장 안 함' }))

    await waitFor(() => expect(currentUrl()).toBe('/'))
    expect(localStorage).toHaveLength(0)
    expect(db.drafts).toMatchObject([{ content: { jobTitle: '서버' } }])
  })

  it('says that the input is a draft when only the job could not be saved', async () => {
    server.use(http.post('/api/jobs', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/jobs/new')
    await user.type(field(/^공고 제목/), '서버')
    await user.click(button('공고 저장'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '공고를 저장하지 못했습니다. 서버에서 오류가 발생했습니다. 입력한 내용은 임시 저장했습니다.',
    )
    expect(db.drafts).toHaveLength(1)
    expect(localStorage).toHaveLength(0)
  })
})

describe('the list of job drafts', () => {
  const rows = () => screen.findAllByRole('row').then((all) => all.slice(1))
  const tab = () => screen.getByRole('button', { name: /^임시 저장/ })

  function addDrafts() {
    const company = addCompany('라온마켓')
    addJob({ company })
    addDraft('JOB', { jobTitle: '데이터 엔지니어', companyId: '' }, timestamp(-4))
    addDraft('JOB', { jobTitle: '서버 개발자', companyId: String(company.id) }, timestamp(0))
    addDraft('JOB', { jobTitle: ' ', companyId: String(company.id) }, timestamp(-1))
    addDraft('INTERVIEW', { title: '기술 면접' })
  }

  it('shows what is missing and when each was saved, last saved first', async () => {
    addDrafts()
    const user = renderApp('/jobs')
    await waitFor(() => expect(tab()).toHaveTextContent('임시 저장 3'))
    await user.click(tab())

    await screen.findByRole('region', { name: '임시 저장한 공고 목록' })
    const texts = (await rows()).map((row) => row.textContent)
    expect(texts[0]).toMatch(/서버 개발자라온마켓필수 항목을 모두 입력했습니다오늘 09:00/)
    expect(texts[1]).toMatch(/제목 없음라온마켓공고 제목이 비어 있습니다어제 09:00/)
    expect(texts[2]).toMatch(/데이터 엔지니어–회사를 선택하지 않았습니다12월 26일 09:00/)
    expect(currentUrl()).toBe('/jobs?drafts=true')
    expect(tab()).toHaveAttribute('aria-pressed', 'true')

    await selectOption(user, screen.getByRole('combobox', { name: '정렬 기준' }), '오래전 저장순')
    expect((await rows())[0]).toHaveTextContent('데이터 엔지니어')
    await user.click(screen.getByRole('link', { name: '서버 개발자 이어서 작성' }))
    expect(await screen.findByLabelText(/^공고 제목/)).toHaveValue('서버 개발자')
  })

  it('names both missing fields, and treats a deleted company as missing', async () => {
    addDraft('JOB', { companyId: '77' })
    renderApp('/jobs?drafts=true')
    expect((await rows())[0]).toHaveTextContent('제목 없음–공고 제목과 회사가 비어 있습니다')
  })

  it('deletes without asking, and undoes one by one with the same time', async () => {
    addDrafts()
    const user = renderApp('/jobs?drafts=true')
    await user.click(await screen.findByRole('button', { name: '서버 개발자 임시 저장 삭제' }))
    expect(await screen.findByText('임시 저장한 공고를 삭제했습니다: 서버 개발자')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    await user.click(button('제목 없음 임시 저장 삭제'))
    await screen.findByText('임시 저장한 공고를 삭제했습니다: 제목 없음')
    await waitFor(() => expect(tab()).toHaveTextContent('임시 저장 1'))

    await user.click(button('실행 취소'))
    await screen.findByText('임시 저장한 공고를 삭제했습니다: 서버 개발자')
    await user.click(button('실행 취소'))
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(4))
    expect((await rows())[0]).toHaveTextContent('서버 개발자라온마켓필수 항목을 모두 입력했습니다오늘 09:00')
    expect(screen.queryByRole('button', { name: '실행 취소' })).not.toBeInTheDocument()
  })

  it('says why a draft could not be deleted', async () => {
    addDrafts()
    server.use(http.delete('/api/drafts/:id', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/jobs?drafts=true')
    await user.click(await screen.findByRole('button', { name: '서버 개발자 임시 저장 삭제' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('임시 저장을 삭제하지 못했습니다')
    expect(await rows()).toHaveLength(3)
  })

  it('searches the title and the company', async () => {
    addDrafts()
    const user = renderApp('/jobs?drafts=true&search=라온')
    expect(await rows()).toHaveLength(2)
    expect(tab()).toHaveTextContent('임시 저장 2')

    cleanup()
    renderApp('/jobs?drafts=true&search=없는말')
    expect(await screen.findByRole('heading', { name: "'없는말'과 맞는 임시 저장이 없습니다" })).toBeInTheDocument()
    await user.click(button('검색어 지우기'))
    expect(await rows()).toHaveLength(3)
  })

  it('shows ten at a time', async () => {
    for (let index = 1; index <= 11; index++) addDraft('JOB', { jobTitle: `공고 ${index}` }, timestamp(-index))
    const user = renderApp('/jobs?drafts=true')
    expect(await rows()).toHaveLength(10)
    await user.click(button('2페이지'))
    expect((await rows()).map((row) => row.textContent)).toEqual([expect.stringContaining('공고 11')])
  })

  it('says when there are none', async () => {
    addJob()
    renderApp('/jobs?drafts=true')
    expect(await screen.findByRole('heading', { name: '임시 저장한 공고가 없습니다' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: '정렬 기준' })).not.toBeInTheDocument()
  })

  it('can be reached before the first job is saved', async () => {
    addDraft('JOB', { jobTitle: '서버' })
    renderApp('/jobs')
    expect(await screen.findByRole('heading', { name: '아직 등록한 공고가 없습니다' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '임시 저장 1' })).toBeInTheDocument()
  })
})
