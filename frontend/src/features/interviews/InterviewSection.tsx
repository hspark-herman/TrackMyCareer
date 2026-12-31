import { RecordSection } from '@/components/RecordSection'
import type { ApiError } from '@/lib/api'
import { formatDate, formatDateTime, formatDaysAgo, formatTimeLeft, parseDateTime } from '@/lib/date'
import { forgetUnsaved, unsavedKey } from '@/lib/unsavedInput'
import { useNow } from '@/lib/useNow'
import { cn } from '@/lib/utils'

import { RESULT_LABELS } from './labels'
import type { Interview, InterviewResult } from './types'

interface InterviewSectionProps {
  jobId: number
  jobName: string
  /** Oldest first, which gives each interview its number. */
  interviews: { data?: Interview[]; error?: ApiError; retry: () => void }
}

export function InterviewSection({ jobId, jobName, interviews }: InterviewSectionProps) {
  const now = useNow()

  return (
    <RecordSection
      name="면접"
      particle="을"
      path="/api/interviews"
      jobName={jobName}
      records={interviews}
      describe={({ interviewAt, title, prepNote, review, result }, index) => {
        const day = interviewAt.slice(0, 10)
        const isUpcoming = parseDateTime(interviewAt) >= now
        const text = isUpcoming ? prepNote : review
        return {
          content: (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-lg font-semibold tabular-nums',
                  isUpcoming ? 'bg-[#dbeafe] text-[#193cb8]' : 'bg-[#f0f0f0] text-[#404040]',
                )}
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 leading-5">
                  <span className="font-semibold wrap-anywhere">{title}</span>
                  <span className="flex flex-col tabular-nums sm:text-right">
                    <span>{formatDateTime(interviewAt)}</span>
                    <span className={cn('text-[13px]', isUpcoming ? 'text-brand' : 'text-muted-foreground')}>
                      {isUpcoming ? (
                        `${formatTimeLeft(interviewAt, now)} - 예정`
                      ) : (
                        <>
                          {formatDaysAgo(day, now)} - <ResultText result={result} />
                        </>
                      )}
                    </span>
                  </span>
                </div>
                {text && <p className="wrap-anywhere whitespace-pre-wrap text-[#404040]">{text}</p>}
              </div>
            </>
          ),
          menuLabel: `${formatDate(day)} 면접 메뉴`,
          deleteDescription: (
            <>
              <strong className="font-medium text-foreground">
                {formatDate(day)} {title}
              </strong>{' '}
              기록이 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없습니다.
            </>
          ),
        }
      }}
      form={{ addPath: `/interviews/new?jobId=${jobId}`, editPath: ({ id }) => `/interviews/${id}/edit` }}
      onDeleted={({ id }) => forgetUnsaved(unsavedKey('Interview', id))}
    />
  )
}

function ResultText({ result }: { result: InterviewResult | null }) {
  const color = result === 'PASSED' ? 'text-[#006045]' : result === 'FAILED' ? 'text-[#9f0712]' : 'text-[#7b3306]'
  return <span className={cn('font-medium', color)}>{result ? RESULT_LABELS[result] : '결과 대기'}</span>
}
