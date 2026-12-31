import { CLOCK_ICON, INTERVIEW_ICON } from '@/components/Icon'
import { SummaryCard } from '@/components/SummaryCard'

import type { Dashboard } from './types'

const CIRCLE = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18'

/** Without data, placeholders stand for the numbers. */
export function SummaryCards({ dashboard }: { dashboard?: Dashboard }) {
  return (
    <section
      aria-label="지원 요약"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(160px,100%),1fr))] gap-4"
    >
      <SummaryCard
        label="총 지원"
        value={dashboard?.totalApplied}
        description="지원일이 있는 공고"
        icon="M21 3L10 14M21 3l-7 18-4-7-7-4z"
      />
      <SummaryCard
        label="면접 진행"
        value={dashboard?.interviews}
        description="현재 상태 기준"
        icon={INTERVIEW_ICON}
      />
      <SummaryCard
        label="오퍼"
        value={dashboard?.offers}
        description="현재 상태 기준"
        icon={`${CIRCLE}M8 12l3 3 5-6`}
      />
      <SummaryCard
        label="불합격"
        value={dashboard?.rejected}
        description="현재 상태 기준"
        icon={`${CIRCLE}M9 9l6 6M15 9l-6 6`}
      />
      <SummaryCard
        label="마감 임박"
        value={dashboard?.deadlinesComingSoon}
        description="7일 안에 마감"
        icon={CLOCK_ICON}
      />
    </section>
  )
}
