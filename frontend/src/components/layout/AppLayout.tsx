import { useEffect } from 'react'
import { Link, NavLink, Outlet } from 'react-router'

import { Icon, PLUS_ICON } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { ReminderWatch } from '@/features/reminders/ReminderWatch'
import { cn } from '@/lib/utils'

import { rememberAppOpened } from './appOpened'
import { HeaderSearch } from './HeaderSearch'
import { SettingsProvider } from './SettingsProvider'

const SETTINGS_ICON =
  'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'

const NAV_ITEMS = [
  { to: '/', label: '대시보드' },
  { to: '/jobs', label: '모든 공고' },
  { to: '/companies', label: '회사들' },
  { to: '/interviews', label: '면접' },
  { to: '/notes', label: '메모' },
]

export function AppLayout() {
  // After the first page has read it.
  useEffect(rememberAppOpened, [])

  return (
    // Clipped sideways, because the save bar of a form is as wide as the window including its scroll bar.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <header className="border-b">
        <div className="mx-auto flex min-h-15 w-full max-w-[1328px] flex-wrap items-center gap-x-5 gap-y-3 px-6 py-3">
          <Link
            to="/"
            aria-label="Track My Career 홈"
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="1" y="9" width="3.5" height="6" rx="1" />
              <rect x="6.25" y="5" width="3.5" height="10" rx="1" />
              <rect x="11.5" y="1" width="3.5" height="14" rx="1" />
            </svg>
          </Link>
          <nav aria-label="주 메뉴" className="flex min-w-0 gap-1 overflow-x-auto">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-9 shrink-0 items-center rounded-md px-3 font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                    isActive ? 'bg-accent' : 'text-muted-foreground',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex min-w-0 flex-[1_1_320px] items-center justify-end gap-2">
            <HeaderSearch />
            <Button asChild variant="ghost" size="icon">
              <NavLink to="/settings" aria-label="설정" className="aria-[current=page]:bg-accent">
                <Icon path={SETTINGS_ICON} className="size-4.5" />
              </NavLink>
            </Button>
            <Button asChild>
              <Link to="/jobs/new">
                <Icon path={PLUS_ICON} />
                신규 공고
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1328px] min-w-0 flex-1 px-6 pt-6 pb-10">
        <SettingsProvider>
          <ReminderWatch />
          <Outlet />
        </SettingsProvider>
      </main>
    </div>
  )
}
