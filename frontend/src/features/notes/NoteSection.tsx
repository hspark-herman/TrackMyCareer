import { RecordSection } from '@/components/RecordSection'
import { formatTimestamp } from '@/lib/date'

import { NoteForm } from './NoteForm'
import type { Note } from './types'

interface NoteSectionProps {
  jobId: number
  jobName: string
  notes: { data?: Note[]; error?: string; retry: () => void }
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
          date,
          body: note.note,
          menuLabel: `${date} 메모 메뉴`,
          deleteDescription: (
            <>
              <strong className="font-medium text-foreground">{date}에 쓴 메모</strong>가 삭제됩니다. 삭제한 뒤에는
              되돌릴 수 없습니다.
            </>
          ),
        }
      }}
      renderForm={(note, onSaved) => <NoteForm jobId={jobId} note={note} onSaved={onSaved} />}
    />
  )
}
