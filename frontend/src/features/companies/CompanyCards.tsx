import type { RefObject } from 'react'
import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { cn } from '@/lib/utils'

import { CompanyMenu } from './CompanyMenu'
import { formatActivity, formatCompanySalary, formatDue, twoDigits } from './figures'
import { ActiveBadge, JobProgress } from './JobProgress'
import type { CompanySummary } from './types'

export interface CompanyListProps {
  /** The companies to show. */
  shown: CompanySummary[]
  companies: CompanySummary[]
  onChanged: () => void
  fallbackFocus: RefObject<HTMLElement | null>
}

export const CARD_GRID = 'grid gap-4 min-[641px]:grid-cols-2 min-[1001px]:grid-cols-3'

export function CompanyCards({ shown, ...props }: CompanyListProps) {
  return (
    <ul className={CARD_GRID}>
      {shown.map((company) => (
        <CompanyCard key={company.id} company={company} {...props} />
      ))}
    </ul>
  )
}

function CompanyCard({ company, ...props }: { company: CompanySummary } & Omit<CompanyListProps, 'shown'>) {
  const { id, companyName, industry, jobCount, lastActivityAt } = company

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <JobAvatar id={id} title={companyName} />
        <div className="flex min-w-0 flex-1 flex-col leading-5 wrap-anywhere">
          <h2 className="text-[15px] font-semibold">
            <Link to={`/companies/${id}`} className="hover:underline">
              {companyName}
            </Link>
          </h2>
          <span className="text-[13px] text-muted-foreground">
            {[industry, formatCompanySalary(company)].filter(Boolean).join(' · ')}
          </span>
        </div>
        <CompanyMenu company={company} {...props} className="-mt-1 -mr-2" />
      </div>
      <div className="mt-auto flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <Link to={`/companies/${id}`} className="inline-flex items-baseline gap-1.5 hover:underline">
            <span className="text-2xl leading-[30px] font-semibold tracking-[-0.02em] tabular-nums">
              {twoDigits(jobCount)}
            </span>{' '}
            <span className="text-muted-foreground">공고</span>
          </Link>
          <ActiveBadge company={company} />
        </div>
        <JobProgress company={company} />
      </div>
      <div className="flex justify-between gap-3 border-t pt-3.5 text-[13px] text-muted-foreground">
        <span>
          최근 활동 <span className="text-foreground">{formatActivity(lastActivityAt)}</span>
        </span>
        <span>
          마감 <Due company={company} />
        </span>
      </div>
    </li>
  )
}

/** How far away the nearest deadline is. */
export function Due({ company: { nearestDeadline } }: { company: CompanySummary }) {
  const due = nearestDeadline && formatDue(nearestDeadline)
  return (
    <span className={cn('font-medium', due === '오늘' ? 'text-destructive' : due ? 'text-foreground' : 'text-muted-foreground')}>
      {due ?? '–'}
    </span>
  )
}
