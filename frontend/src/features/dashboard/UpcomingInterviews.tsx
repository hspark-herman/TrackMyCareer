import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { Badge } from '@/components/ui/badge'
import { formatDateTime, formatRelativeDay, formatTimeLeft, parseDateTime } from '@/lib/date'
import { useNow } from '@/lib/useNow'

import { ListCard, ListRow } from './ListCard'
import type { UpcomingInterview } from './types'

export function UpcomingInterviews({ interviews }: { interviews: UpcomingInterview[] }) {
  const now = useNow()
  // An interview can start while the page is open.
  const upcoming = interviews.filter((interview) => parseDateTime(interview.interviewAt) >= now)

  return (
    <ListCard
      title="예정된 면접"
      description={upcoming.length > 0 ? `가까운 날짜순으로 ${upcoming.length}건` : '가까운 날짜순'}
      items={upcoming}
      emptyMessage="예정된 면접이 없습니다."
      renderItem={(interview) => <InterviewRow key={interview.id} interview={interview} now={now} />}
    />
  )
}

function InterviewRow({ interview, now }: { interview: UpcomingInterview; now: Date }) {
  const { jobId, jobTitle, companyName, interviewAt, jobDescriptionStart } = interview

  return (
    <ListRow
      avatar={<JobAvatar id={jobId} title={jobTitle} />}
      title={
        <Link to={`/jobs/${jobId}`} className="flex min-w-0 font-medium hover:underline">
          <span className="truncate">{jobDescriptionStart ?? jobTitle}</span>
          <span className="max-w-[50%] shrink-0 truncate whitespace-pre"> - {companyName}</span>
        </Link>
      }
      details={
        <>
          <span className="wrap-anywhere">{jobTitle}</span>
          <Badge className="tabular-nums">{formatTimeLeft(interviewAt, now)}</Badge>
        </>
      }
      when={formatRelativeDay(interviewAt, now)}
      date={formatDateTime(interviewAt)}
    />
  )
}
