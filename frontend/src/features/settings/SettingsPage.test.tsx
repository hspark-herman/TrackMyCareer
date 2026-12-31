import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, test } from 'vitest'

import { addCompany, addInterview, addJob, addNote, backupFile, db, problem, requestsTo, server } from '@/test/fakeApi'
import { recordDownloads } from '@/test/downloads'
import { renderApp } from '@/test/renderApp'
import { timestamp } from '@/test/time'

let downloads: string[]

beforeEach(() => {
  localStorage.clear()
  downloads = recordDownloads()
})

function addSampleData() {
  const job = addJob()
  addJob({ archivedAt: timestamp(-1) })
  addInterview(job, '2027-01-05T14:00:00')
  addNote(job, '메모', timestamp(-1))
}

const createButton = () => screen.findByRole('button', { name: '백업 파일 만들기' })

function toFile(content: unknown) {
  const text = typeof content === 'string' ? content : JSON.stringify(content)
  return new File([text], 'track-my-career-2026-12-27-2040.json', { type: 'application/json' })
}

async function chooseFile(user: ReturnType<typeof renderApp>, content: unknown) {
  await createButton()
  await user.upload(screen.getByLabelText('복원할 백업 파일'), toFile(content))
}

test('opens from the top bar and shows how much is stored', async () => {
  addSampleData()
  const user = renderApp('/')

  await user.click(screen.getByRole('link', { name: '설정' }))

  expect(screen.getByRole('heading', { level: 1, name: '설정' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '설정' })).toHaveAttribute('aria-current', 'page')
  expect(await screen.findByText('공고 2건, 회사 1곳, 면접 1건, 메모 1건')).toBeInTheDocument()
})

test('downloads a backup and remembers when', async () => {
  const user = renderApp('/settings')
  expect(await screen.findByText(/아직 백업하지 않았습니다/)).toBeInTheDocument()

  await user.click(await createButton())

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('백업 파일을 만들었습니다'))
  expect(downloads).toEqual(['track-my-career-2026-12-30-0900.json'])
  expect(screen.getByText(/마지막 백업: 12월 30일 \(수\)/)).toBeInTheDocument()
  expect(localStorage.getItem('lastBackupAt')).not.toBeNull()
})

test('explains why a backup failed and does not count it', async () => {
  server.use(http.get('/api/backup', () => problem(500, '서버에서 오류가 발생했습니다.')))
  const user = renderApp('/settings')

  await user.click(await createButton())

  expect(await screen.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')
  expect(downloads).toEqual([])
  expect(screen.getByText(/아직 백업하지 않았습니다/)).toBeInTheDocument()
})

test('exports every job as CSV, with archived ones, and does not count that as a backup', async () => {
  addSampleData()
  const user = renderApp('/settings')

  await user.click(await screen.findByRole('button', { name: 'CSV 받기' }))

  expect(await screen.findByText('공고 2건을 CSV로 받았습니다')).toBeInTheDocument()
  expect(downloads).toEqual(['track-my-career-jobs-2026-12-30-1000.csv'])
  expect(requestsTo('GET', '/api/jobs/export/all')).toHaveLength(1)
  expect(localStorage.getItem('lastBackupAt')).toBeNull()
})

test('explains next to the button why the CSV file failed', async () => {
  server.use(http.get('/api/jobs/export/all', () => problem(500, '서버에서 오류가 발생했습니다.')))
  const user = renderApp('/settings')

  await user.click(await screen.findByRole('button', { name: 'CSV 받기' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')
  expect(downloads).toEqual([])
})

test('compares the backup with the current data before restoring', async () => {
  addSampleData()
  const backup = backupFile()
  addCompany('나중에 추가한 회사')
  const user = renderApp('/settings')

  await chooseFile(user, backup)

  const dialog = await screen.findByRole('alertdialog', { name: '백업 내용으로 복원할까요?' })
  const rows = within(dialog).getAllByRole('row').map((row) => row.textContent)
  expect(rows).toEqual(['항목지금백업', '공고2건2건', '회사2곳1곳', '면접1건1건', '메모1건1건'])
  expect(requestsTo('POST', '/api/backup/restore')).toHaveLength(0)

  await user.click(within(dialog).getByRole('button', { name: '취소' }))

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(db.companies).toHaveLength(2)
})

test('replaces the data after confirmation', async () => {
  addSampleData()
  const backup = backupFile()
  addCompany('나중에 추가한 회사')
  const user = renderApp('/settings')
  await chooseFile(user, backup)

  await user.click(await screen.findByRole('button', { name: '복원' }))

  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  expect(screen.getByRole('status')).toHaveTextContent('백업 내용으로 복원했습니다')
  expect(requestsTo('POST', '/api/backup/restore')[0].body).toEqual(backup)
  expect(await screen.findByText('공고 2건, 회사 1곳, 면접 1건, 메모 1건')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '파일 선택' })).toHaveFocus()
})

test('backs up the current data from the dialog', async () => {
  const user = renderApp('/settings')
  await chooseFile(user, backupFile())

  await user.click(await screen.findByRole('button', { name: '먼저 백업하기' }))

  expect(await screen.findByRole('button', { name: '백업했습니다' })).toBeInTheDocument()
  expect(downloads).toHaveLength(1)
  expect(screen.getByRole('alertdialog')).toBeInTheDocument()
})

test('keeps the dialog open with the reason when restoring fails', async () => {
  server.use(http.post('/api/backup/restore', () => problem(400, '이 앱보다 더 새로운 버전에서 만든 백업입니다.')))
  const user = renderApp('/settings')
  await chooseFile(user, backupFile())

  await user.click(await screen.findByRole('button', { name: '복원' }))

  const dialog = screen.getByRole('alertdialog')
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('이 앱보다 더 새로운 버전에서 만든 백업입니다.')
})

test('cannot be closed while restoring', async () => {
  let finish = () => {}
  const finished = new Promise<void>((resolve) => (finish = resolve))
  server.use(
    http.post('/api/backup/restore', async () => {
      await finished
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const user = renderApp('/settings')
  await chooseFile(user, backupFile())
  await user.click(await screen.findByRole('button', { name: '복원' }))

  expect(await screen.findByRole('button', { name: '복원하는 중' })).toBeDisabled()
  await user.keyboard('{Escape}')
  expect(screen.getByRole('alertdialog')).toBeInTheDocument()

  finish()
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
})

test.each([
  ['text', '이력서'],
  ['other JSON', { name: 'package' }],
  ['null', null],
])('refuses a file that is not a backup: %s', async (_, content) => {
  const user = renderApp('/settings')

  await chooseFile(user, content)

  expect(await screen.findByRole('alert')).toHaveTextContent('백업 파일이 아니거나 파일이 손상되었습니다.')
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

describe('the calendar file', () => {
  it('has the upcoming interviews', async () => {
    const job = addJob()
    addInterview(job, '2027-01-05T14:00:00')
    addInterview(job, '2026-12-20T14:00:00')
    const user = renderApp('/settings')
    expect(await screen.findByText(/^예정된 면접 1건을 \.ics 파일로 받습니다\./)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '파일 받기' }))

    expect(await screen.findByText('면접 1건을 파일로 받았습니다')).toBeInTheDocument()
    expect(downloads).toEqual(['track-my-career-interviews-2026-12-30-1000.ics'])
  })

  it('is not offered without upcoming interviews', async () => {
    renderApp('/settings')

    expect(await screen.findByText('예정된 면접이 없습니다.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '파일 받기' })).toBeDisabled()
  })

  it('explains why it failed', async () => {
    addInterview(addJob(), '2027-01-05T14:00:00')
    server.use(http.get('/api/interviews/calendar', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/settings')
    await screen.findByText(/^예정된 면접 1건/)

    await user.click(screen.getByRole('button', { name: '파일 받기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')
    expect(downloads).toEqual([])
  })
})

describe('deleting everything', () => {
  async function openDialog(user: ReturnType<typeof renderApp>) {
    await user.click(await screen.findByRole('button', { name: '모두 삭제' }))
    return within(await screen.findByRole('alertdialog', { name: '모든 데이터를 삭제할까요?' }))
  }

  it('needs the confirmation to be typed, and leads to the empty dashboard', async () => {
    addSampleData()
    db.settings = { ...db.settings, startPage: 'JOBS' }
    localStorage.setItem('unsavedJob.new', '{}')
    localStorage.setItem('unsavedInterview.5.draft7', '{}')
    localStorage.setItem('companyView', 'table')
    const user = renderApp('/settings')
    await screen.findByText('공고 2건, 회사 1곳, 면접 1건, 메모 1건')
    const dialog = await openDialog(user)
    expect(dialog.getByText(/^공고 2건, 회사 1곳, 면접 1건, 메모 1건과 작성 중인 항목이 모두 삭제됩니다\./)).toBeInTheDocument()
    const confirm = dialog.getByRole('button', { name: '삭제' })

    await user.type(dialog.getByLabelText("계속하려면 '모두 삭제'를 입력하세요"), '모두')
    expect(confirm).toBeDisabled()
    await user.type(dialog.getByLabelText("계속하려면 '모두 삭제'를 입력하세요"), ' 삭제 ')
    await user.click(confirm)

    expect(await screen.findByRole('heading', { level: 1, name: '대시보드' })).toBeInTheDocument()
    expect(db.jobs).toEqual([])
    expect(db.settings.startPage).toBe('JOBS')
    // The input that a form could not save belongs to the data, unlike the view of a list.
    expect(Object.keys(localStorage)).not.toContain('unsavedJob.new')
    expect(Object.keys(localStorage)).not.toContain('unsavedInterview.5.draft7')
    expect(localStorage.getItem('companyView')).toBe('table')
  })

  it('offers a backup first, and forgets what was typed when it is closed', async () => {
    addSampleData()
    const user = renderApp('/settings')
    let dialog = await openDialog(user)
    await user.click(dialog.getByRole('button', { name: '먼저 백업하기' }))
    expect(await dialog.findByRole('button', { name: '백업했습니다' })).toBeInTheDocument()
    expect(downloads).toHaveLength(1)

    await user.type(dialog.getByRole('textbox'), '모두 삭제')
    await user.click(dialog.getByRole('button', { name: '취소' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '모두 삭제' })).toHaveFocus()
    dialog = await openDialog(user)
    expect(dialog.getByRole('button', { name: '삭제' })).toBeDisabled()
    expect(db.jobs).toHaveLength(2)
  })

  it('stays open with the reason when it fails', async () => {
    addSampleData()
    localStorage.setItem('unsavedJob.new', '{}')
    server.use(http.delete('/api/data', () => problem(500, '서버에서 오류가 발생했습니다.')))
    const user = renderApp('/settings')
    const dialog = await openDialog(user)

    await user.type(dialog.getByRole('textbox'), '모두 삭제')
    await user.click(dialog.getByRole('button', { name: '삭제' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent('서버에서 오류가 발생했습니다.')
    expect(localStorage.getItem('unsavedJob.new')).toBe('{}')
  })
})
