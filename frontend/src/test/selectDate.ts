import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

import { formatFullDate } from '@/lib/date'

/** Opens a date picker and picks an API date, which must not be before the month that opens. */
export async function selectDate(user: UserEvent, trigger: HTMLElement, value: string) {
  await user.click(trigger)
  const grid = await screen.findByRole('grid')
  const calendar = within(grid.closest<HTMLElement>('[role="dialog"]')!)
  const name = new RegExp(`${formatFullDate(value)} `)
  while (!calendar.queryByRole('button', { name })) {
    await user.click(calendar.getByRole('button', { name: '다음 달로 이동' }))
  }
  await user.click(calendar.getByRole('button', { name }))
  await waitFor(() => expect(screen.queryByRole('grid')).not.toBeInTheDocument())
}
