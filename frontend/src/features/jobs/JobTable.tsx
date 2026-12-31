import type { ComponentProps, ReactNode } from 'react'
import { Link, useLocation } from 'react-router'

import { Icon, UNARCHIVE_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { Loading } from '@/components/Loading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { daysUntil, formatDate, formatTimestamp } from '@/lib/date'
import { cn } from '@/lib/utils'

import { formatSalary } from './salary'
import { StatusBadge } from './StatusBadge'
import type { JobSummary } from './types'
import { columnsOf, type JobColumn } from './useJobColumns'
import type { JobSort } from './useJobListParams'

const CELL = 'px-3 py-3.5'

const WIDTHS: Record<JobColumn, string> = {
  company: 'w-[12%]',
  status: 'w-[11%]',
  source: 'w-[11%]',
  salary: 'w-[15%]',
  appliedDate: 'w-[9%]',
  date: 'w-[9%]',
  timeLeft: 'w-[10%] text-right',
}

interface JobTableProps {
  jobs: JobSummary[]
  /** Shows when each job was archived, and a button to restore it, instead of its deadline. */
  archived: boolean
  sort: JobSort
  hidden: JobColumn[]
  onUnarchive: (job: JobSummary) => void
}

export function JobTable({ jobs, archived, sort, hidden, onUnarchive }: JobTableProps) {
  const { search } = useLocation()
  const columns = columnsOf(archived).filter(({ column }) => !hidden.includes(column))

  return (
    <JobTableFrame archived={archived} sort={sort} hidden={hidden}>
      {jobs.map((job) => (
        <TableRow key={job.id} className="hover:bg-[#fafafa]">
          <TableRowHead className={cn(CELL, 'pl-6 last:pr-6')}>
            <div className="flex items-center gap-3">
              <JobAvatar id={job.id} title={job.jobTitle} />
              <div className="flex min-w-0 flex-col gap-0.5 leading-5 wrap-anywhere">
                <Link to={`/jobs/${job.id}`} state={{ listSearch: search }} className="hover:underline">
                  {job.jobTitle}
                </Link>
                {job.location && (
                  <span className="text-[13px] font-normal text-muted-foreground">{job.location}</span>
                )}
              </div>
            </div>
          </TableRowHead>
          {columns.map(({ column }) => (
            <JobCell key={column} job={job} column={column} archived={archived} />
          ))}
          {archived && (
            <TableCell className={cn(CELL, 'pr-6 text-right')}>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                aria-label={`${job.companyName} ${job.jobTitle} 보관 해제`}
                onClick={() => onUnarchive(job)}
              >
                <Icon path={UNARCHIVE_ICON} className="size-3.5" />
                보관 해제
              </Button>
            </TableCell>
          )}
        </TableRow>
      ))}
    </JobTableFrame>
  )
}

function JobCell({ job, column, archived }: { job: JobSummary; column: JobColumn; archived: boolean }) {
  // Time left matters only for saved jobs. The others already have an application.
  const days = job.deadline ? daysUntil(job.deadline) : null
  const isOpen = job.appliedStatus === 'SAVED' && !job.expired && days !== null && days >= 0
  const cell = cn(CELL, 'last:pr-6')

  switch (column) {
    case 'company':
      return (
        <TableCell className={cn(cell, 'wrap-anywhere')}>
          <Link to={`/companies/${job.companyId}`} className="hover:underline">
            {job.companyName}
          </Link>
        </TableCell>
      )
    case 'status':
      return (
        <TableCell className={cell}>
          <StatusBadge status={job.appliedStatus} inList />
        </TableCell>
      )
    case 'source':
      return <TableCell className={cn(cell, 'wrap-anywhere text-muted-foreground')}>{job.source ?? '–'}</TableCell>
    case 'salary':
      return <TableCell className={cn(cell, 'tabular-nums')}>{formatSalary(job) ?? '–'}</TableCell>
    case 'appliedDate':
      return (
        <TableCell className={cn(cell, 'text-muted-foreground')}>
          {job.appliedDate ? formatDate(job.appliedDate) : '–'}
        </TableCell>
      )
    case 'date':
      return archived ? (
        <TableCell className={cn(cell, 'text-muted-foreground')}>
          {job.archivedAt && formatTimestamp(job.archivedAt)}
        </TableCell>
      ) : (
        <TableCell className={cn(cell, !isOpen && 'text-muted-foreground')}>
          {job.deadline ? formatDate(job.deadline) : '–'}
        </TableCell>
      )
    case 'timeLeft':
      return (
        <TableCell className={cn(cell, 'text-right')}>
          {job.expired && <Badge>만료</Badge>}
          {isOpen && (days === 0 ? <Badge className="bg-destructive text-white">오늘</Badge> : <Badge>D-{days}</Badge>)}
        </TableCell>
      )
  }
}

const PLACEHOLDER_WIDTHS: Record<JobColumn, string> = {
  company: 'w-16',
  status: 'w-18',
  source: 'w-15',
  salary: 'w-29',
  appliedDate: 'w-14',
  date: 'w-14',
  timeLeft: 'ml-auto w-9',
}

type FrameProps = Pick<JobTableProps, 'archived' | 'sort' | 'hidden'>

export function JobTableLoading({ archived, sort, hidden }: FrameProps) {
  const columns = columnsOf(archived).filter(({ column }) => !hidden.includes(column))

  return (
    <Loading className="flex flex-col gap-4">
      <JobTableFrame archived={archived} sort={sort} hidden={hidden}>
        {Array.from({ length: 10 }, (_, row) => (
          <TableRow key={row}>
            <TableCell className={cn(CELL, 'pl-6')}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-lg" />
                <div className="flex flex-col gap-3 py-1">
                  <Skeleton className={row % 2 ? 'w-30' : 'w-24'} />
                  <Skeleton className="h-3 w-14" />
                </div>
              </div>
            </TableCell>
            {columns.map(({ column }) => (
              <TableCell key={column} className={cn(CELL, 'last:pr-6')}>
                <Skeleton className={PLACEHOLDER_WIDTHS[column]} />
              </TableCell>
            ))}
            {archived && (
              <TableCell className={cn(CELL, 'pr-6')}>
                <Skeleton className="ml-auto w-20" />
              </TableCell>
            )}
          </TableRow>
        ))}
      </JobTableFrame>
      <div className="flex h-9 items-center">
        <Skeleton className="w-24" />
      </div>
    </Loading>
  )
}

/** The box, the column names, and the widths, which the placeholders share. */
function JobTableFrame({ archived, sort, hidden, children }: FrameProps & { children: ReactNode }) {
  const columns = columnsOf(archived).filter(({ column }) => !hidden.includes(column))

  return (
    <section
      aria-label={archived ? '보관한 공고 목록' : '공고 목록'}
      className="min-w-0 overflow-hidden rounded-lg border shadow-xs"
    >
      <Table className="min-w-[1040px]">
        <TableHeader className="bg-[#fafafa]">
          <TableRow>
            <Head className="w-[23%] pl-6">공고</Head>
            {columns.map(({ column, label }) =>
              column === 'date' ? (
                <SortedHead key={column} label={label} sort={sort} />
              ) : (
                <Head key={column} className={cn(WIDTHS[column], 'last:pr-6')}>
                  {label}
                </Head>
              ),
            )}
            {archived && (
              <Head className="relative w-[10%] pr-6">
                <span className="sr-only">작업</span>
              </Head>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </section>
  )
}

export function Head({ className, ...props }: ComponentProps<typeof TableHead>) {
  return <TableHead className={cn('px-3 py-2.5 text-sm font-medium', className)} {...props} />
}

function SortedHead({ label, sort }: { label: string; sort: JobSort }) {
  const ascending = sort.endsWith(',asc')

  return (
    <Head aria-sort={ascending ? 'ascending' : 'descending'} className={cn(WIDTHS.date, 'last:pr-6')}>
      <span className="inline-flex items-center gap-1.5 text-foreground">
        {label}
        <Icon path={ascending ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'} className="size-3.5" />
      </span>
    </Head>
  )
}
