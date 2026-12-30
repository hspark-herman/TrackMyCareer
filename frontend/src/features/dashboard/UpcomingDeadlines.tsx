import { Link } from 'react-router'

import { WORK_TYPE_LABELS } from '@/features/jobs/labels'
import type { JobSummary } from '@/features/jobs/types'
import { daysUntil, formatDateWithWeekday } from '@/lib/date'
import { cn } from '@/lib/utils'

const HEAD_CELL = 'pr-3 pb-3 text-[13px] font-normal text-muted-foreground'
const CELL = 'border-t py-[17px] pr-3'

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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr>
                <th scope="col" className={cn(HEAD_CELL, 'w-[26%]')}>공고</th>
                <th scope="col" className={cn(HEAD_CELL, 'w-[18%]')}>회사</th>
                <th scope="col" className={cn(HEAD_CELL, 'w-[16%]')}>출처</th>
                <th scope="col" className={cn(HEAD_CELL, 'w-[15%]')}>근무 형태</th>
                <th scope="col" className={cn(HEAD_CELL, 'w-[15%]')}>마감일</th>
                <th scope="col" className={cn(HEAD_CELL, 'w-[10%] pr-0 text-right whitespace-nowrap')}>남은 기간</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <DeadlineRow key={job.id} job={job} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function DeadlineRow({ job }: { job: JobSummary }) {
  const days = job.deadline ? daysUntil(job.deadline) : null

  return (
    <tr>
      <th scope="row" className={cn(CELL, 'font-medium')}>
        <Link to={`/jobs/${job.id}`} className="hover:underline">
          {job.jobTitle}
        </Link>
      </th>
      <td className={cn(CELL, 'text-muted-foreground')}>{job.companyName}</td>
      <td className={cn(CELL, 'text-muted-foreground')}>{job.source}</td>
      <td className={cn(CELL, 'text-muted-foreground')}>{job.workType && WORK_TYPE_LABELS[job.workType]}</td>
      <td className={CELL}>{job.deadline && formatDateWithWeekday(job.deadline)}</td>
      <td className={cn(CELL, 'pr-0 text-right font-medium whitespace-nowrap', days === 0 && 'text-brand')}>
        {days !== null && (days === 0 ? '오늘' : `D-${days}`)}
      </td>
    </tr>
  )
}
