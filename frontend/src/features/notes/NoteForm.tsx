import { useState } from 'react'

import { Field } from '@/components/Field'
import { FormDialogActions } from '@/components/FormDialogContent'
import { Textarea } from '@/components/ui/textarea'
import { apiPost, apiPut } from '@/lib/api'
import { useSave } from '@/lib/useSave'

import type { Note } from './types'

interface NoteFormProps {
  jobId: number
  note: Note | null
  onSaved: () => void
}

export function NoteForm({ jobId, note, onSaved }: NoteFormProps) {
  const [text, setText] = useState(note?.note ?? '')
  const { isSaving, errors, message, clearErrors, save } = useSave()

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        void save(async () => {
          await (note ? apiPut(`/api/notes/${note.id}`, { note: text }) : apiPost('/api/notes', { jobId, note: text }))
          onSaved()
        })
      }}
    >
      <Field id="note-text" label="메모" required error={errors.note}>
        <Textarea
          id="note-text"
          rows={6}
          value={text}
          placeholder="면접 질문, 연락받은 내용, 준비할 것 등을 적어 두세요."
          aria-required="true"
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={errors.note ? 'note-text-error' : undefined}
          onChange={(event) => {
            setText(event.target.value)
            clearErrors()
          }}
        />
      </Field>
      <FormDialogActions submitLabel={note ? '저장' : '추가'} isSaving={isSaving} message={message} />
    </form>
  )
}
