import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'

import { cn } from '@/lib/utils'

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 border-b px-3.5 py-5 md:w-56 md:gap-9 md:border-r md:border-b-0 md:py-8">
        <div className="flex items-center gap-2.5 px-2.5 text-base font-semibold tracking-[-0.01em]">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <rect x="0" y="14" width="6" height="8" rx="2" className="fill-brand" />
            <rect x="8" y="7" width="6" height="15" rx="2" className="fill-brand" />
            <rect x="16" y="0" width="6" height="22" rx="2" className="fill-foreground" />
          </svg>
          <span>Track My Career</span>
        </div>
        <nav aria-label="주 메뉴" className="flex gap-0.5 md:flex-col">
          <NavItem to="/" label="대시보드">
            <path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />
          </NavItem>
          <NavItem to="/jobs" label="전체 공고">
            <path d="M3 8h18v12H3zM8 8V4h8v4M3 13h18" />
          </NavItem>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-[clamp(20px,4vw,56px)] pt-8 pb-14">
        <Outlet />
      </main>
    </div>
  )
}

function NavItem({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex h-9 items-center gap-2.5 rounded-md px-2.5 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring',
          isActive ? 'bg-accent font-semibold' : 'text-muted-foreground',
        )
      }
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
      <span>{label}</span>
    </NavLink>
  )
}
