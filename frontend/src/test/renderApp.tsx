import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { routes } from '@/routes'

let router: ReturnType<typeof createBrowserRouter> | undefined

/** Opens the whole app at a path, as a browser would. */
export function renderApp(path: string) {
  // The router of the previous test would still follow the address.
  router?.dispose()
  window.history.replaceState(null, '', path)
  router = createBrowserRouter(routes)
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

/** Opens the form for a new job, which waits for the settings that fill it in. */
export async function openJobForm(path = '/jobs/new') {
  const user = renderApp(path)
  await screen.findByLabelText(/^공고 제목/)
  return user
}

export function currentUrl(): string {
  return window.location.pathname + decodeURIComponent(window.location.search)
}
