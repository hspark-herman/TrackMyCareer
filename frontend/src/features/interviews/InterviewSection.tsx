import { RecordSection } from '@/components/RecordSection'
import { daysUntil, formatDate } from '@/lib/date'
import { cn } from '@/lib/utils'

import { InterviewForm } from './InterviewForm'
import type { Interview } from './types'

interface InterviewSectionProps {
  jobId: number
  jobName: string
  interviews: { data?: Interview[]; error?: string; retry: () => void }
}

export function InterviewSection({ jobId, jobName, interviews }: InterviewSectionProps) {
  return (
    <RecordSection
      name="면접"
      particle="을"
      path="/api/interviews"
      jobName={jobName}
      // The API returns the oldest first.
      records={{ ...interviews, data: interviews.data && [...interviews.data].reverse() }}
      describe={(interview) => {
        const date = formatDate(interview.date)
        const type = interview.type ?? '면접'
        const days = daysUntil(interview.date)
        return {
          date,
          body: (
            <>
              <span className={cn(days >= 0 && 'font-medium')}>{type}</span>
              {days >= 0 && <span className="text-brand"> {timeLeft(days)}</span>}
            </>
          ),
          menuLabel: `${date} 면접 메뉴`,
          deleteDescription: (
            <>
              <strong className="font-medium text-foreground">
                {date} {type}
              </strong>{' '}
              기록이 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없습니다.
            </>
          ),
        }
      }}
      renderForm={(interview, onSaved) => <InterviewForm jobId={jobId} interview={interview} onSaved={onSaved} />}
    />
  )
}

function timeLeft(days: number): string {
  if (days === 0) return '오늘'
  return days === 1 ? '내일' : `D-${days}`
}
