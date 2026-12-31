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
import type { JobSort } from './useJobListParams'

const CELL = 'px-3 py-3.5'

interface JobTableProps {
  jobs: JobSummary[]
  /** Shows when each job was archived, and a button to restore it, instead of its deadline. */
  archived: boolean
  sort: JobSort
  onUnarchive: (job: JobSummary) => void
}

export function JobTable({ jobs, archived, sort, onUnarchive }: JobTableProps) {
  const { search } = useLocation()

  return (
    <JobTableFrame archived={archived} sort={sort}>
      {jobs.map((job) => (
        <TableRow key={job.id} className="hover:bg-[#fafafa]">
          <TableRowHead className={cn(CELL, 'pl-6')}>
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
          <TableCell className={cn(CELL, 'wrap-anywhere')}>
            <Link to={`/companies/${job.companyId}`} className="hover:underline">
              {job.companyName}
            </Link>
          </TableCell>
          <TableCell className={CELL}>
            <StatusBadge status={job.appliedStatus} inList />
          </TableCell>
          <TableCell className={cn(CELL, 'wrap-anywhere text-muted-foreground')}>{job.source ?? '–'}</TableCell>
          <TableCell className={cn(CELL, 'tabular-nums')}>{formatSalary(job) ?? '–'}</TableCell>
          <TableCell className={cn(CELL, 'text-muted-foreground')}>
            {job.appliedDate ? formatDate(job.appliedDate) : '–'}
          </TableCell>
          {archived ? (
            <>
              <TableCell className={cn(CELL, 'text-muted-foreground')}>
                {job.archivedAt && formatTimestamp(job.archivedAt)}
              </TableCell>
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
            </>
          ) : (
            <DeadlineCells job={job} />
          )}
        </TableRow>
      ))}
    </JobTableFrame>
  )
}

export function JobTableLoading({ archived, sort }: Pick<JobTableProps, 'archived' | 'sort'>) {
  return (
    <Loading className="flex flex-col gap-4">
      <JobTableFrame archived={archived} sort={sort}>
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
            {['w-16', 'w-18', 'w-15', 'w-29', 'w-14', 'w-14'].map((width, index) => (
              <TableCell key={index} className={CELL}>
                <Skeleton className={width} />
              </TableCell>
            ))}
            <TableCell className={cn(CELL, 'pr-6')}>
              <Skeleton className="ml-auto w-9" />
            </TableCell>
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
function JobTableFrame({ archived, sort, children }: Pick<JobTableProps, 'archived' | 'sort'> & { children: ReactNode }) {
  return (
    <section
      aria-label={archived ? '보관한 공고 목록' : '공고 목록'}
      className="min-w-0 overflow-hidden rounded-lg border shadow-xs"
    >
      <Table className="min-w-[1040px]">
        <TableHeader className="bg-[#fafafa]">
          <TableRow>
            <Head className="w-[23%] pl-6">공고</Head>
            <Head className="w-[12%]">회사</Head>
            <Head className="w-[11%]">상태</Head>
            <Head className="w-[11%]">출처</Head>
            <Head className="w-[15%]">연봉</Head>
            <Head className="w-[9%]">지원일</Head>
            <SortedHead label={archived ? '보관일' : '마감일'} sort={sort} />
            {archived ? (
              <Head className="relative w-[10%] pr-6">
                <span className="sr-only">작업</span>
              </Head>
            ) : (
              <Head className="w-[10%] pr-6 text-right">남은 기간</Head>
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
    <Head aria-sort={ascending ? 'ascending' : 'descending'} className="w-[9%]">
      <span className="inline-flex items-center gap-1.5 text-foreground">
        {label}
        <Icon path={ascending ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'} className="size-3.5" />
      </span>
    </Head>
  )
}

/** Time left matters only for saved jobs. The others already have an application. */
function DeadlineCells({ job }: { job: JobSummary }) {
  const days = job.deadline ? daysUntil(job.deadline) : null
  const isOpen = job.appliedStatus === 'SAVED' && !job.expired && days !== null && days >= 0

  return (
    <>
      <TableCell className={cn(CELL, !isOpen && 'text-muted-foreground')}>
        {job.deadline ? formatDate(job.deadline) : '–'}
      </TableCell>
      <TableCell className={cn(CELL, 'pr-6 text-right')}>
        {job.expired && <Badge>만료</Badge>}
        {isOpen && (days === 0 ? <Badge className="bg-destructive text-white">오늘</Badge> : <Badge>D-{days}</Badge>)}
      </TableCell>
    </>
  )
}
