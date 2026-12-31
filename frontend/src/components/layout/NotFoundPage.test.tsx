import { screen } from '@testing-library/react'
import { delay, http } from 'msw'
import { describe, expect, it } from 'vitest'

import { addJob, server } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

describe('pages that do not exist', () => {
  it('leads from an unknown address to the dashboard', async () => {
    renderApp('/nope')

    expect(await screen.findByRole('heading', { level: 1, name: '페이지를 찾을 수 없습니다' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '대시보드로 이동' })).toHaveAttribute('href', '/')
  })

  it.each(['/jobs/999', '/jobs/999/edit', '/jobs/abc'])('leads from %s to the lists of jobs', async (path) => {
    renderApp(path)

    expect(await screen.findByRole('heading', { level: 1, name: '공고를 찾을 수 없습니다' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '모든 공고 보기' })).toHaveAttribute('href', '/jobs')
    expect(screen.getByRole('link', { name: '보관됨 보기' })).toHaveAttribute('href', '/jobs?archived=true')
    // Trying again would not help.
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
  })

  it.each([
    ['', '백엔드 개발자'],
    ['/edit', '공고 수정'],
  ])('shows placeholders while a job loads slowly (%s)', async (suffix, heading) => {
    const job = addJob()
    server.use(http.get('/api/jobs/:id', async () => void (await delay(700))))
    renderApp(`/jobs/${job.id}${suffix}`)

    expect(await screen.findByText('불러오는 중입니다')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    expect(screen.queryByText('불러오는 중입니다')).not.toBeInTheDocument()
  })
})
