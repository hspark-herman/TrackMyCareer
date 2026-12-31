import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { Button } from '@/components/ui/button'
import { formatRelativeDay, formatTime, formatTimeLeft } from '@/lib/date'

import { PersonAvatar } from './InterviewList'
import { FORMATS } from './labels'
import { describePlace, meetingLink } from './meetingLink'
import type { Interview } from './types'

export function NextInterview({ interview, now }: { interview: Interview; now: Date }) {
  const { jobId, jobTitle, companyName, team, interviewAt, durationMinutes, title, interviewers, format } = interview
  const link = meetingLink(interview)
  const place = describePlace(interview)

  return (
    <section
      aria-label="다음 면접"
      className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-xl border border-l-4 border-l-brand bg-card p-6 shadow-xs"
    >
      <div className="flex min-w-[150px] shrink-0 flex-col gap-0.5">
        <span className="text-[13px] font-semibold text-brand">다음 면접 · {formatTimeLeft(interviewAt, now, '뒤')}</span>
        <span className="text-4xl leading-[1.2] font-semibold tracking-[-0.03em] tabular-nums">{formatTime(interviewAt)}</span>
        <span className="text-muted-foreground">
          {formatRelativeDay(interviewAt, now)} · {durationMinutes}분
        </span>
      </div>
      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <JobAvatar id={jobId} title={jobTitle} className="size-6 rounded-sm text-xs" />
          <span className="font-medium">{companyName}</span>
          <span className="text-muted-foreground">{jobTitle}</span>
          {team && (
            <span className="rounded-[11px] bg-muted px-[9px] text-xs leading-[22px] font-medium text-[#404040]">{team}</span>
          )}
        </div>
        <h2 className="text-xl leading-[1.35] font-semibold tracking-[-0.02em]">
          <Link to={`/jobs/${jobId}?tab=interviews`} className="hover:underline">
            {title}
          </Link>
        </h2>
        {(interviewers.length > 0 || place) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[#404040]">
            {interviewers.length > 0 && (
              <>
                <PersonAvatar name={interviewers[0].name} className="size-6 text-[11px]" />
                <span>{interviewers.map(({ name, role }) => (role ? `${name} (${role})` : name)).join(', ')}</span>
              </>
            )}
            {place && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                {interviewers.length > 0 && '· '}
                {format && <Icon path={FORMATS[format].icon} className="size-3.5" />}
                {place}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-[0_1_148px] flex-col gap-2">
        {link && (
          <Button asChild>
            <a href={link} target="_blank" rel="noreferrer">
              <Icon path={FORMATS.VIDEO.icon} />
              회의 참여
            </a>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link to={`/jobs/${jobId}?tab=notes`}>준비 내용 보기</Link>
        </Button>
      </div>
    </section>
  )
}
