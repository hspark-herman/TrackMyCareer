import { ErrorNotice } from '@/components/ErrorNotice'
import { NoJobsYet } from '@/components/NoJobsYet'
import { formatLongDate } from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'

import { AddOpportunity } from './AddOpportunity'
import { SummaryCards } from './SummaryCards'
import type { Dashboard } from './types'
import { UpcomingDeadlines } from './UpcomingDeadlines'
import { UpcomingInterviews } from './UpcomingInterviews'

export function DashboardPage() {
  const { data: dashboard, error, retry } = useApiGet<Dashboard>('/api/dashboard')

  return (
    <div className="flex flex-col gap-4">
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">대시보드</h1>
        <span className="text-muted-foreground">{formatLongDate(new Date())}</span>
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
          {dashboard.totalJobs === 0 ? (
            <NoJobsYet description="지원할 공고를 저장해 두면 7일 안에 마감되는 공고를 여기에서 바로 볼 수 있습니다." />
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(520px,100%),1fr))] items-start gap-4">
                <UpcomingDeadlines jobs={dashboard.upcomingDeadlines} />
                <UpcomingInterviews interviews={dashboard.upcomingInterviews} />
              </div>
              <AddOpportunity />
            </>
          )}
        </>
      )}
    </div>
  )
}
