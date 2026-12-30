import { cn } from '@/lib/utils'

import type { Dashboard } from './types'

export function SummaryCards({ dashboard }: { dashboard: Dashboard }) {
  return (
    <section aria-label="지원 요약" className="flex flex-wrap gap-x-6 gap-y-7">
      <SummaryCard label="총 지원" value={dashboard.totalApplied} />
      <SummaryCard label="면접 진행" value={dashboard.interviews} />
      <SummaryCard label="오퍼" value={dashboard.offers} />
      <SummaryCard label="불합격" value={dashboard.rejected} />
      <SummaryCard label="마감 임박" value={dashboard.deadlinesComingSoon} highlight />
    </section>
  )
}

function SummaryCard({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="flex flex-[1_1_130px] flex-col gap-2">
      <h2 className="text-muted-foreground">{label}</h2>
      <span
        className={cn(
          'text-[56px] leading-none font-medium tracking-[-0.045em]',
          highlight && 'text-brand',
          value === 0 && 'text-zero',
        )}
      >
        {value}
      </span>
    </div>
  )
}
