import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { formatLongDate } from '@/lib/date'

import { SummaryCards } from './SummaryCards'
import { UpcomingDeadlines } from './UpcomingDeadlines'
import { useDashboard } from './useDashboard'

export function DashboardPage() {
  const { state, retry } = useDashboard()
  const isEmpty = state.status === 'success' && state.dashboard.totalJobs === 0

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

      {state.status === 'loading' && (
        <p role="status" className="text-muted-foreground">
          대시보드를 불러오는 중입니다.
        </p>
      )}

      {state.status === 'error' && (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p className="text-destructive">{state.message}</p>
          <Button variant="outline" onClick={retry}>
            다시 시도
          </Button>
        </div>
      )}

      {state.status === 'success' && (
        <>
          <SummaryCards dashboard={state.dashboard} />
          {isEmpty ? <NoJobs /> : <UpcomingDeadlines jobs={state.dashboard.upcomingDeadlines} />}
        </>
      )}
    </div>
  )
}

function NoJobs() {
  return (
    <section className="flex flex-col items-center gap-2.5 border-t py-22 text-center">
      <h2 className="text-xl leading-[1.4] font-semibold tracking-[-0.02em]">아직 등록한 공고가 없습니다</h2>
      <p className="max-w-[400px] text-[15px] leading-[1.65] text-balance text-muted-foreground">
        지원할 공고를 저장해 두면 7일 안에 마감되는 공고를 여기에서 바로 볼 수 있습니다.
      </p>
      <Button asChild size="lg" className="mt-3.5">
        <Link to="/jobs/new">첫 공고 추가</Link>
      </Button>
    </section>
  )
}
