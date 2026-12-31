import { useState } from 'react'
import { Navigate } from 'react-router'

import { DashboardLoading } from '@/features/dashboard/DashboardLoading'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { useSettings } from '@/lib/useSettings'

import { isAppOpened } from './appOpened'

const PATHS = { DASHBOARD: null, JOBS: '/jobs', INTERVIEWS: '/interviews' }

/** The dashboard, or the page chosen in the settings when the app has just been opened in this tab. */
export function StartPage() {
  const [isOpening] = useState(() => !isAppOpened())
  const { settings, isPending } = useSettings()

  if (isOpening && isPending) return <DashboardLoading />
  const path = isOpening && PATHS[settings.startPage]
  return path ? <Navigate to={path} replace /> : <DashboardPage />
}
