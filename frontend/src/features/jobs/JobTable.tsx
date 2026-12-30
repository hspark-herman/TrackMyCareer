import { Link, useLocation } from 'react-router'

import { daysUntil, formatDate } from '@/lib/date'
import { cn } from '@/lib/utils'

import { StatusLabel } from './StatusLabel'
import type { JobSummary } from './types'
import type { DeadlineSort } from './useJobListParams'

const HEAD_CELL = 'pr-3 pb-3 text-[13px] font-normal text-muted-foreground'
const CELL = 'border-t py-[17px] pr-3'

interface JobTableProps {
  jobs: JobSummary[]
  sort: DeadlineSort
  onSortChange: (sort: DeadlineSort) => void
}

export function JobTable({ jobs, sort, onSortChange }: JobTableProps) {
  const ascending = sort === 'deadline,asc'
  const { search } = useLocation()

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr>
            <th scope="col" className={cn(HEAD_CELL, 'w-[28%]')}>공고</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-[20%]')}>회사</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-[18%]')}>상태</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-[14%]')}>지원일</th>
            <th
              scope="col"
              aria-sort={ascending ? 'ascending' : 'descending'}
              className={cn(HEAD_CELL, 'w-[20%]')}
            >
              <button
                type="button"
                onClick={() => onSortChange(ascending ? 'deadline,desc' : 'deadline,asc')}
                className="cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                마감일 <span aria-hidden="true">{ascending ? '↑' : '↓'}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <th scope="row" className={cn(CELL, 'font-medium')}>
                <Link to={`/jobs/${job.id}`} state={{ listSearch: search }} className="hover:underline">
                  {job.jobTitle}
                </Link>
              </th>
              <td className={cn(CELL, 'text-muted-foreground')}>{job.companyName}</td>
              <td className={CELL}>
                <StatusLabel status={job.appliedStatus} />
              </td>
              <td className={cn(CELL, 'text-muted-foreground')}>{job.appliedDate && formatDate(job.appliedDate)}</td>
              <td className={CELL}>
                <Deadline job={job} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Time left matters only for saved jobs. The others already have an application. */
function Deadline({ job }: { job: JobSummary }) {
  if (!job.deadline) return null
  const days = daysUntil(job.deadline)
  const isOpen = job.appliedStatus === 'SAVED' && !job.expired && days >= 0

  return (
    <div className="flex items-center justify-between gap-3">
      <span className={cn(!isOpen && 'text-muted-foreground')}>{formatDate(job.deadline)}</span>
      {job.expired && <span className="rounded-full bg-[#f0f0f0] px-2 py-px text-[13px] text-[#5a5a5a]">만료</span>}
      {isOpen && (
        <span className={cn('font-medium', days === 0 && 'text-brand')}>{days === 0 ? '오늘' : `D-${days}`}</span>
      )}
    </div>
  )
}
