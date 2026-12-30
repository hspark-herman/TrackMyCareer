import { Link } from 'react-router'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { WORK_TYPE_LABELS } from '@/features/jobs/labels'
import type { JobSummary } from '@/features/jobs/types'
import { daysUntil, formatDateWithWeekday } from '@/lib/date'
import { cn } from '@/lib/utils'

export function UpcomingDeadlines({ jobs }: { jobs: JobSummary[] }) {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h2 className="text-base font-semibold tracking-[-0.01em]">마감 임박 공고</h2>
        <span className="text-muted-foreground">저장해 둔 공고 중 7일 안에 마감</span>
      </div>
      {jobs.length === 0 ? (
        <p className="border-t py-[17px] text-muted-foreground">7일 안에 마감되는 공고가 없습니다.</p>
      ) : (
        <Table className="min-w-[780px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[26%]">공고</TableHead>
              <TableHead className="w-[18%]">회사</TableHead>
              <TableHead className="w-[16%]">출처</TableHead>
              <TableHead className="w-[15%]">근무 형태</TableHead>
              <TableHead className="w-[15%]">마감일</TableHead>
              <TableHead className="w-[10%] pr-0 text-right whitespace-nowrap">남은 기간</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((job) => (
              <DeadlineRow key={job.id} job={job} />
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

function DeadlineRow({ job }: { job: JobSummary }) {
  const days = job.deadline ? daysUntil(job.deadline) : null

  return (
    <TableRow>
      <TableRowHead>
        <Link to={`/jobs/${job.id}`} className="hover:underline">
          {job.jobTitle}
        </Link>
      </TableRowHead>
      <TableCell className="text-muted-foreground">{job.companyName}</TableCell>
      <TableCell className="text-muted-foreground">{job.source}</TableCell>
      <TableCell className="text-muted-foreground">{job.workType && WORK_TYPE_LABELS[job.workType]}</TableCell>
      <TableCell>{job.deadline && formatDateWithWeekday(job.deadline)}</TableCell>
      <TableCell className={cn('pr-0 text-right font-medium whitespace-nowrap', days === 0 && 'text-brand')}>
        {days !== null && (days === 0 ? '오늘' : `D-${days}`)}
      </TableCell>
    </TableRow>
  )
}
