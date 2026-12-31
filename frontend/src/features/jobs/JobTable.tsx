import { Link, useLocation } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { daysUntil, formatDate, formatTimestamp } from '@/lib/date'
import { cn } from '@/lib/utils'

import { StatusLabel } from './StatusLabel'
import type { JobSummary } from './types'
import type { DeadlineSort } from './useJobListParams'

interface JobTableProps {
  jobs: JobSummary[]
  /** Shows when each job was archived instead of its deadline. The API sorts these, latest first. */
  archived: boolean
  sort: DeadlineSort
  onSortChange: (sort: DeadlineSort) => void
}

export function JobTable({ jobs, archived, sort, onSortChange }: JobTableProps) {
  const ascending = sort === 'deadline,asc'
  const { search } = useLocation()

  return (
    <Table className="min-w-[720px]">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[28%]">공고</TableHead>
          <TableHead className="w-[20%]">회사</TableHead>
          <TableHead className="w-[18%]">상태</TableHead>
          <TableHead className="w-[14%]">지원일</TableHead>
          {archived ? (
            <TableHead className="w-[20%]">보관일</TableHead>
          ) : (
            <TableHead aria-sort={ascending ? 'ascending' : 'descending'} className="w-[20%]">
              <Button
                variant="link"
                size="link"
                onClick={() => onSortChange(ascending ? 'deadline,desc' : 'deadline,asc')}
                className="whitespace-pre text-muted-foreground hover:text-foreground hover:no-underline focus-visible:ring-inset focus-visible:ring-offset-0"
              >
                마감일 <span aria-hidden="true">{ascending ? '↑' : '↓'}</span>
              </Button>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.id}>
            <TableRowHead>
              <Link to={`/jobs/${job.id}`} state={{ listSearch: search }} className="hover:underline">
                {job.jobTitle}
              </Link>
            </TableRowHead>
            <TableCell className="text-muted-foreground">{job.companyName}</TableCell>
            <TableCell>
              <StatusLabel status={job.appliedStatus} />
            </TableCell>
            <TableCell className="text-muted-foreground">{job.appliedDate && formatDate(job.appliedDate)}</TableCell>
            <TableCell>
              {archived ? job.archivedAt && formatTimestamp(job.archivedAt) : <Deadline job={job} />}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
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
      {job.expired && <Badge>만료</Badge>}
      {isOpen && (
        <span className={cn('font-medium', days === 0 && 'text-brand')}>{days === 0 ? '오늘' : `D-${days}`}</span>
      )}
    </div>
  )
}
