import { RecordSection } from '@/components/RecordSection'
import type { ApiError } from '@/lib/api'
import { formatDaysAgo, formatTimestamp, formatTimestampWithTime, toApiDate } from '@/lib/date'

import { NoteForm } from './NoteForm'
import type { Note } from './types'

interface NoteSectionProps {
  jobId: number
  jobName: string
  notes: { data?: Note[]; error?: ApiError; retry: () => void }
}

export function NoteSection({ jobId, jobName, notes }: NoteSectionProps) {
  return (
    <RecordSection
      name="메모"
      particle="를"
      path="/api/notes"
      jobName={jobName}
      records={notes}
      describe={(note) => {
        const date = formatTimestamp(note.createdAt)
        return {
          content: (
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-[13px] text-muted-foreground tabular-nums">
                {formatTimestampWithTime(note.createdAt)} - {formatDaysAgo(toApiDate(new Date(note.createdAt)))}
              </span>
              <p className="wrap-anywhere whitespace-pre-wrap">{note.note}</p>
            </div>
          ),
          menuLabel: `${date} 메모 메뉴`,
          deleteDescription: (
            <>
              <strong className="font-medium text-foreground">{date}에 쓴 메모</strong>가 삭제됩니다. 삭제한 뒤에는
              되돌릴 수 없습니다.
            </>
          ),
        }
      }}
      form={{ render: (note, onSaved) => <NoteForm jobId={jobId} note={note} onSaved={onSaved} /> }}
    />
  )
}
