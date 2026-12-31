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
      description={upcoming.length > 0 ? `가까운 날짜순으로 ${upcoming.length}건` : '앞으로 볼 면접'}
      items={upcoming}
      // A button to add an interview joins this once the interview form is a page of its own.
      empty={{
        icon: 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5',
        title: '예정된 면접이 없습니다',
        description: '면접이 잡히면 일정을 추가해 두고 미리 준비하세요.',
      }}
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
