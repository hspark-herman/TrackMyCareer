import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, expect, test } from 'vitest'

import { recordDownloads } from '@/test/downloads'
import { addCompany, addJob, problem, requestsTo, server } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'
import { day, timestamp } from '@/test/time'

let downloads: string[]

beforeEach(() => {
  downloads = recordDownloads()
})

const button = () => screen.findByRole('button', { name: '내보내기' })

test('exports every page of the list with its search, filters, and order', async () => {
  const company = addCompany('가온헬스')
  for (let index = 1; index <= 12; index++) addJob({ company, location: '성수', source: 'LinkedIn' })
  addJob({ company, location: '판교' })
  const user = renderApp(
    `/jobs?search=백엔드&status=SAVED&company=${company.id}&location=성수&sort=deadline,desc&page=2`,
  )
  await screen.findByRole('table')

  await user.click(await button())

  expect(await screen.findByText('공고 12건을 CSV로 받았습니다.')).toBeInTheDocument()
  expect(downloads).toEqual([`track-my-career-jobs-${day(0)}-1000.csv`])
  expect(Object.fromEntries(requestsTo('GET', '/api/jobs/export')[0].query)).toEqual({
    search: '백엔드',
    status: 'SAVED',
    companyId: String(company.id),
    location: '성수',
    sort: 'deadline,desc',
  })
})

test('exports the archive on its own, and shows one message at a time', async () => {
  addJob({ jobTitle: '하나', archivedAt: timestamp(-1) })
  addJob({ jobTitle: '둘', archivedAt: timestamp(-2) })
  addJob()
  const user = renderApp('/jobs?archived=true')
  await user.click(await screen.findByRole('button', { name: /하나 보관 해제$/ }))
  await screen.findByText(/공고의 보관을 해제했습니다/)

  await user.click(await button())

  expect(await screen.findByText('공고 1건을 CSV로 받았습니다.')).toBeInTheDocument()
  expect(requestsTo('GET', '/api/jobs/export')[0].query.get('archived')).toBe('true')
  expect(screen.queryByText(/공고의 보관을 해제했습니다/)).not.toBeInTheDocument()

  // The undo button comes back with its message.
  await user.click(screen.getByRole('button', { name: '알림 닫기' }))
  expect(screen.queryByText(/CSV로 받았습니다/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '실행 취소' })).toBeInTheDocument()
})

test('says why the export failed, and tries again', async () => {
  server.use(http.get('/api/jobs/export', () => problem(500, '서버에서 오류가 발생했습니다.'), { once: true }))
  addJob()
  const user = renderApp('/jobs')
  await screen.findByRole('table')

  await user.click(await button())

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('CSV 파일을 만들지 못했습니다')
  expect(alert).toHaveTextContent('서버에서 오류가 발생했습니다.')
  expect(downloads).toEqual([])
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('공고 1건을 CSV로 받았습니다.')).toBeInTheDocument()
})

test('cannot export a list without results, and drafts have no export', async () => {
  addJob()
  const user = renderApp('/jobs?status=OFFER')
  await screen.findByRole('heading', { name: '오퍼 상태인 공고가 없습니다' })
  expect(await button()).toBeDisabled()

  await user.click(screen.getByRole('button', { name: /^임시 저장/ }))
  await waitFor(() => expect(screen.queryByRole('button', { name: '내보내기' })).not.toBeInTheDocument())
})
