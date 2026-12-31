import { useState } from 'react'

export type CompanyView = 'card' | 'table'

const KEY = 'companyView'

/** How the list looks. The browser remembers it. */
export function useCompanyView() {
  const [view, setView] = useState<CompanyView>(() => (localStorage.getItem(KEY) === 'table' ? 'table' : 'card'))

  function changeView(next: CompanyView) {
    setView(next)
    localStorage.setItem(KEY, next)
  }

  return [view, changeView] as const
}
