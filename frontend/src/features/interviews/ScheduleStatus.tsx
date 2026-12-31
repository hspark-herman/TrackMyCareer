import { Icon, WARNING_ICON } from '@/components/Icon'
import { formatDayDistance, formatTimeRange } from '@/lib/date'

import { LOCAL_ZONE } from './timeZones'
import type { InterviewOverlaps } from './types'

interface ScheduleStatusProps {
  isComplete: boolean
  /** Local time. Undefined until the server has converted it from another zone. */
  localAt?: string
  timeZone: string
  durationMinutes: number
  /** Left out for a past interview, and until the server has answered. */
  overlaps?: InterviewOverlaps['overlaps']
}

/** Says when the interview is in local time, and whether there is another one at that time. */
export function ScheduleStatus({ isComplete, localAt, timeZone, durationMinutes, overlaps }: ScheduleStatusProps) {
  const [first, ...others] = overlaps ?? []

  return (
    <div className="-mt-2 flex flex-col gap-1 text-[13px] leading-5 text-muted-foreground">
      {!isComplete && <p>날짜와 시간을 정하면 다른 면접과 겹치는지 확인합니다.</p>}
      {localAt && (
        <p>
          {timeZone !== LOCAL_ZONE && '서울 시간 '}
          {formatTimeRange(localAt, durationMinutes)} · {formatDayDistance(localAt)}
        </p>
      )}
      <div role="status">
        {overlaps && !first && (
          <p className="flex items-center gap-2 text-[#006045]">
            <Icon path="M5 12.5l4.5 4.5L19 7.5" className="size-3.5" strokeWidth="2.5" />
            다른 면접과 겹치지 않습니다.
          </p>
        )}
        {first && (
          <p className="flex items-start gap-2 text-warning">
            <Icon path={WARNING_ICON} className="mt-[3px] size-3.5" />
            <span className="min-w-0 wrap-anywhere">
              {`${first.interviewAt.slice(11, 16)} ${first.companyName} ${first.title}(${first.durationMinutes}분)`}
              {others.length > 0 && ` 외 ${others.length}건`}과 시간이 겹칩니다. 그래도 저장할 수 있습니다.
            </span>
          </p>
        )}
      </div>
    </div>
  )
}
