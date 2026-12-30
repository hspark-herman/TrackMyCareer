import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

/** Opens a select and picks an option by its label. */
export async function selectOption(user: UserEvent, trigger: HTMLElement, label: string) {
  await user.click(trigger)
  await user.click(await screen.findByRole('option', { name: label }))
  await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
}
