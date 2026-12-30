import { useState } from 'react'

import { Field } from '@/components/Field'
import { FormDialogActions } from '@/components/FormDialogContent'
import { OptionSelect } from '@/components/OptionSelect'
import { Input } from '@/components/ui/input'
import { apiPost, apiPut } from '@/lib/api'
import { useSave } from '@/lib/useSave'

import type { Interview } from './types'

const TYPES = ['전화 면접', '기술 면접', '최종 면접', '기타']

interface InterviewFormProps {
  jobId: number
  interview: Interview | null
  onSaved: () => void
}

export function InterviewForm({ jobId, interview, onSaved }: InterviewFormProps) {
  const [date, setDate] = useState(interview?.date ?? '')
  const [type, setType] = useState(interview?.type ?? '')
  const { isSaving, errors, message, clearErrors, save } = useSave()

  // The API accepts any text, so keep a type that is not in the list.
  const savedType = interview?.type
  const types = savedType && !TYPES.includes(savedType) ? [savedType, ...TYPES] : TYPES

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        void save(async () => {
          const body = { date: date || null, type: type || null }
          await (interview ? apiPut(`/api/interviews/${interview.id}`, body) : apiPost('/api/interviews', { jobId, ...body }))
          onSaved()
        })
      }}
    >
      <Field id="interview-date" label="날짜" required error={errors.date}>
        <Input
          id="interview-date"
          type="date"
          max="9999-12-31"
          value={date}
          aria-required="true"
          aria-invalid={errors.date ? true : undefined}
          aria-describedby={errors.date ? 'interview-date-error' : undefined}
          onChange={(event) => {
            setDate(event.target.value)
            clearErrors()
          }}
        />
      </Field>
      <Field id="interview-type" label="면접 유형" error={errors.type}>
        <OptionSelect
          id="interview-type"
          value={type}
          onValueChange={setType}
          options={types.map((option) => ({ value: option, label: option }))}
          placeholder="선택 안 함"
          isClearable
        />
      </Field>
      <FormDialogActions submitLabel={interview ? '저장' : '추가'} isSaving={isSaving} message={message} />
    </form>
  )
}
