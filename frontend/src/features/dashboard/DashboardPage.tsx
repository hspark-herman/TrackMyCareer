import { Link } from 'react-router'

import { ErrorNotice } from '@/components/ErrorNotice'
import { NoJobsYet } from '@/components/NoJobsYet'
import { Button } from '@/components/ui/button'
import { formatLongDate } from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'

import { SummaryCards } from './SummaryCards'
import type { Dashboard } from './types'
import { UpcomingDeadlines } from './UpcomingDeadlines'

export function DashboardPage() {
  const { data: dashboard, error, retry } = useApiGet<Dashboard>('/api/dashboard')
  const isEmpty = dashboard?.totalJobs === 0

  return (
    <div className="flex flex-col gap-16">
      <header className="flex min-h-[38px] flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-xl font-semibold tracking-[-0.02em]">대시보드</h1>
          <span className="text-muted-foreground">{formatLongDate(new Date())}</span>
        </div>
        {!isEmpty && (
          <Button asChild>
            <Link to="/jobs/new">공고 추가</Link>
          </Button>
        )}
      </header>

      {error && <ErrorNotice message={error} onRetry={retry} />}

      {!error && !dashboard && (
        <p role="status" className="text-muted-foreground">
          대시보드를 불러오는 중입니다.
        </p>
      )}

      {dashboard && (
        <>
          <SummaryCards dashboard={dashboard} />
          {isEmpty ? (
            <NoJobsYet
              className="py-22"
              description="지원할 공고를 저장해 두면 7일 안에 마감되는 공고를 여기에서 바로 볼 수 있습니다."
            />
          ) : (
            <UpcomingDeadlines jobs={dashboard.upcomingDeadlines} />
          )}
        </>
      )}
    </div>
  )
}
