import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Pagination } from './Pagination'

function renderPage(current: number, totalPages: number) {
  const onPageChange = vi.fn()
  render(
    <Pagination
      page={{ page: current - 1, size: 10, totalElements: totalPages * 10 - 3, totalPages }}
      onPageChange={onPageChange}
    />,
  )
  return onPageChange
}

/** The page numbers and gaps in order, without the arrows. */
function shownPages() {
  return within(screen.getByRole('navigation')).getByRole('button', { current: 'page' }).parentElement!.textContent
}

describe('Pagination', () => {
  it.each([
    [1, 7, '1234567'],
    [1, 10, '1234…10'],
    [5, 10, '1…456…10'],
    [10, 10, '1…78910'],
  ])('on page %i of %i shows %s', (current, total, expected) => {
    renderPage(current, total)

    expect(shownPages()).toBe(expected)
  })

  it('shows the range of the last page', () => {
    renderPage(3, 3)

    expect(screen.getByRole('status')).toHaveTextContent('27건 중 21–27')
    expect(screen.queryByRole('button', { name: '다음 페이지' })).not.toBeInTheDocument()
  })

  it('reports page numbers that start at 1', async () => {
    const onPageChange = renderPage(2, 3)

    await userEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
    await userEvent.click(screen.getByRole('button', { name: '1페이지' }))

    expect(onPageChange.mock.calls).toEqual([[3], [1]])
  })

  it('has no page buttons for a single page', () => {
    renderPage(1, 1)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
