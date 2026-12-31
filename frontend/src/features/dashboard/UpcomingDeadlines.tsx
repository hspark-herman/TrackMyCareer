import { useState } from 'react'
import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { OptionSelect } from '@/components/OptionSelect'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { STATUS_LABELS } from '@/features/jobs/labels'
import type { JobSummary } from '@/features/jobs/types'
import { daysUntil, formatDateWithWeekday, formatDeadlineTime } from '@/lib/date'

import { ListCard, ListRow } from './ListCard'

type Sort = 'nearest' | 'latest' | 'title' | 'company'

const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: 'nearest', label: '마감일 빠른순' },
  { value: 'latest', label: '마감일 늦은순' },
  { value: 'title', label: '공고 제목순' },
  { value: 'company', label: '회사명순' },
]

/** The API returns the nearest deadline first, and jobs that compare as equal keep that order. */
function sortJobs(jobs: JobSummary[], sort: Sort): JobSummary[] {
  switch (sort) {
    case 'nearest':
      return jobs
    case 'latest':
      return [...jobs].reverse()
    case 'title':
      return [...jobs].sort((a, b) => a.jobTitle.localeCompare(b.jobTitle, 'ko'))
    case 'company':
      return [...jobs].sort((a, b) => a.companyName.localeCompare(b.companyName, 'ko'))
  }
}

export function UpcomingDeadlines({ jobs }: { jobs: JobSummary[] }) {
  const [sort, setSort] = useState<Sort>('nearest')

  return (
    <ListCard
      title="마감 임박 공고"
      description={
        jobs.length > 0 ? `저장해 둔 공고 중 7일 안에 마감되는 ${jobs.length}건` : '저장해 둔 공고 중 7일 안에 마감되는 공고'
      }
      actions={
        <>
          {jobs.length > 1 && (
            <div className="relative w-[156px]">
              <Icon
                path="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"
                className="pointer-events-none absolute top-2.5 left-3 text-muted-foreground"
              />
              <OptionSelect
                aria-label="정렬 기준"
                className="border-button-border pl-9 font-medium"
                value={sort}
                onValueChange={(value) => setSort(value as Sort)}
                options={SORT_OPTIONS}
                placeholder="정렬 기준"
              />
            </div>
          )}
          <Button asChild variant="outline">
            <Link to="/jobs?status=SAVED">전체 보기</Link>
          </Button>
        </>
      }
      order={sort}
      items={sortJobs(jobs, sort)}
      empty={{
        icon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4l3 2',
        title: '급한 마감이 없습니다',
        description: '저장한 공고의 마감일이 7일 안으로 다가오면 여기에 표시합니다.',
        action: (
          <Button asChild variant="outline">
            <Link to="/jobs?status=SAVED">저장한 공고 보기</Link>
          </Button>
        ),
      }}
      renderItem={(job) => <DeadlineRow key={job.id} job={job} />}
    />
  )
}

function DeadlineRow({ job }: { job: JobSummary }) {
  // Every job in this list has a deadline.
  const deadline = job.deadline!
  const days = daysUntil(deadline)

  return (
    <ListRow
      avatar={<JobAvatar id={job.id} title={job.jobTitle} />}
      title={
        <Link to={`/jobs/${job.id}`} className="self-start font-medium wrap-anywhere hover:underline">
          {job.jobTitle}
        </Link>
      }
      details={
        <>
          <span className="wrap-anywhere">{job.companyName}</span>
          <Badge>{STATUS_LABELS[job.appliedStatus]}</Badge>
        </>
      }
      when={days === 0 ? <span className="text-destructive">오늘</span> : `D-${days}`}
      date={formatDateWithWeekday(deadline) + formatDeadlineTime(deadline)}
    />
  )
}
