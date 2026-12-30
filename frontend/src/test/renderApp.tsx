import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'

/** Opens the whole app at a path, as a browser would. */
export function renderApp(path: string) {
  window.history.replaceState(null, '', path)
  render(<App />)
  return userEvent.setup()
}

export function currentUrl(): string {
  return window.location.pathname + decodeURIComponent(window.location.search)
}
