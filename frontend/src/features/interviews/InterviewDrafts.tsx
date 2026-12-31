import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { Button } from '@/components/ui/button'
import { formatDate, formatSavedTime } from '@/lib/date'
import { cn } from '@/lib/utils'

import type { InterviewFormValues } from './interviewFormValues'
import { FIELD_LABELS } from './labels'
import { cityOf, LOCAL_ZONE } from './timeZones'
import { draftTitle, type InterviewDraft } from './useInterviewDrafts'

/** The other required fields always have a value. */
const REQUIRED = ['jobId', 'type', 'title', 'date', 'time'] satisfies (keyof InterviewFormValues)[]

interface InterviewDraftsProps {
  drafts: InterviewDraft[]
  now: Date
  onDelete: (item: InterviewDraft) => void
}

/** The interviews that were started but not saved, above the planned ones. */
export function InterviewDrafts({ drafts, now, onDelete }: InterviewDraftsProps) {
  return (
    <section aria-label="작성 중인 면접" className="min-w-0 rounded-xl border border-dashed border-[#c4c4c4] bg-card">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-6 py-3">
        <h2 className="font-semibold">작성 중 {drafts.length}개</h2>
        <span className="text-[13px] text-muted-foreground">일정을 저장하기 전에는 예정 면접에 포함되지 않습니다</span>
      </div>
      <ul>
        {drafts.map((item) => (
          <DraftRow key={item.draft.id} item={item} now={now} onDelete={() => onDelete(item)} />
        ))}
      </ul>
    </section>
  )
}

function DraftRow({ item, now, onDelete }: { item: InterviewDraft; now: Date; onDelete: () => void }) {
  const { draft, values, job } = item
  const { date, time, timeZone } = values
  const title = draftTitle(item)
  const path = `/interviews/new?draft=${draft.id}`
  const missing = REQUIRED.filter((name) => (name === 'jobId' ? !job : !values[name].trim())).map((name) => FIELD_LABELS[name])
  const details = [
    job ? `${job.companyName} - ${job.jobTitle}` : '공고 미정',
    // The other times on the page are local.
    time && timeZone !== LOCAL_ZONE && `${cityOf(timeZone)} 시간`,
    `${formatSavedTime(draft.savedAt, now)} 저장`,
  ]

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t px-6 py-3.5 leading-5">
      <div className="flex w-16 shrink-0 flex-col tabular-nums">
        <span className={cn('font-semibold', !time && 'text-muted-foreground')}>{time || '미정'}</span>
        <span className="text-[13px] text-muted-foreground">{date ? formatDate(date) : '날짜 미정'}</span>
      </div>
      <JobAvatar id={job?.id ?? 0} title={job?.jobTitle ?? ''} />
      <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link to={path} className="leading-[22px] font-medium wrap-anywhere hover:underline">
            {title}
          </Link>
          <span
            className={cn(
              'rounded-[11px] px-[9px] text-xs leading-[22px] font-medium',
              missing.length > 0 ? 'bg-[#fef3c6] text-[#7b3306]' : 'bg-muted text-[#404040]',
            )}
          >
            {missing.length > 0 ? `${missing.join(', ')} 필요` : '필수 항목 입력 완료'}
          </span>
        </div>
        <span className="text-[13px] wrap-anywhere text-muted-foreground">{details.filter(Boolean).join(' · ')}</span>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to={path} aria-label={`${title} 이어서 작성`}>
            이어서 작성
          </Link>
        </Button>
        <Button variant="outline" size="sm" className="text-destructive" aria-label={`${title} 삭제`} onClick={onDelete}>
          삭제
        </Button>
      </div>
    </li>
  )
}
