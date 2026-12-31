import { Badge } from '@/components/ui/badge'
import type { ApplicationStatus } from '@/features/jobs/types'
import { cn } from '@/lib/utils'

import { countActive } from './figures'
import type { CompanySummary } from './types'

const KINDS: { status: ApplicationStatus; label: string; color: string }[] = [
  { status: 'OFFER', label: '오퍼', color: 'bg-success' },
  { status: 'INTERVIEWING', label: '면접', color: 'bg-brand' },
  { status: 'APPLIED', label: '지원', color: 'bg-[#8ab4ff]' },
  { status: 'REJECTED', label: '불합격', color: 'bg-[#e5484d]' },
]

interface JobProgressProps {
  company: Pick<CompanySummary, 'jobCount' | 'statusCounts'>
  /** Names offers even when there are none. */
  showsOffers?: boolean
}

/** A bar with the jobs of a company by status. Saved, withdrawn, and archived jobs are the gray rest. */
export function JobProgress({ company: { jobCount, statusCounts }, showsOffers = false }: JobProgressProps) {
  const kinds = KINDS.map((kind) => ({ ...kind, count: statusCounts[kind.status] ?? 0 }))
  const rest = jobCount - kinds.reduce((sum, { count }) => sum + count, 0)
  const parts = [...kinds, { status: 'REST', count: rest, color: 'bg-[#d4d4d4]' }].filter(({ count }) => count > 0)

  return (
    <>
      <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-sm bg-[#ebebeb]">
        {parts.map(({ status, count, color }) => (
          <span key={status} className={color} style={{ flex: `${count} 1 0` }} />
        ))}
      </div>
      <div className="flex min-h-5 flex-wrap gap-x-3.5 gap-y-0.5 text-[13px] leading-5 text-[#404040] tabular-nums">
        {kinds
          .filter(({ status, count }) => showsOffers || status !== 'OFFER' || count > 0)
          .map(({ status, label, color, count }) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={cn('size-2 rounded-[2px]', color)} />
              {label} {count}
            </span>
          ))}
      </div>
    </>
  )
}

export function ActiveBadge({ company }: { company: CompanySummary }) {
  const active = countActive(company)

  return (
    <Badge
      className={cn(
        'shrink-0 rounded-full px-2.5 leading-6 whitespace-nowrap',
        active > 0 ? 'bg-[#dbeafe] text-[#193cb8]' : 'text-[#5c5c5c]',
      )}
    >
      {active}개 진행 중
    </Badge>
  )
}
