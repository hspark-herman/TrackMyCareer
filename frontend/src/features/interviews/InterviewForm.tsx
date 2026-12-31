import { useState } from 'react'

import { DatePicker } from '@/components/DatePicker'
import { Field } from '@/components/Field'
import { FormDialogActions } from '@/components/FormDialogContent'
import { OptionSelect } from '@/components/OptionSelect'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { apiPost, apiPut } from '@/lib/api'
import { formatTime } from '@/lib/date'
import { useSave } from '@/lib/useSave'

import type { Interview } from './types'

const TYPES = ['전화 면접', '기술 면접', '최종 면접', '기타']

interface InterviewFormProps {
  jobId: number
  interview: Interview | null
  onSaved: () => void
}

export function InterviewForm({ jobId, interview, onSaved }: InterviewFormProps) {
  const [date, setDate] = useState(interview?.interviewAt.slice(0, 10) ?? '')
  const [time, setTime] = useState(interview ? formatTime(interview.interviewAt) : '')
  const [type, setType] = useState(interview?.type ?? '')
  const [summary, setSummary] = useState(interview?.summary ?? '')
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
          const body = {
            interviewAt: date && time ? `${date}T${time}` : null,
            type: type || null,
            summary: summary.trim() || null,
          }
          await (interview ? apiPut(`/api/interviews/${interview.id}`, body) : apiPost('/api/interviews', { jobId, ...body }))
          onSaved()
        })
      }}
    >
      <div className="flex flex-col gap-2">
        <div className="flex gap-3">
          <Field id="interview-date" label="날짜" required className="flex-[3]">
            <DatePicker
              id="interview-date"
              value={date}
              aria-invalid={errors.interviewAt && !date ? true : undefined}
              aria-describedby={errors.interviewAt ? 'interview-at-error' : undefined}
              onValueChange={(value) => {
                setDate(value)
                clearErrors()
              }}
            />
          </Field>
          <Field id="interview-time" label="시간" required className="flex-[2]">
            <Input
              id="interview-time"
              type="time"
              value={time}
              aria-required="true"
              aria-invalid={errors.interviewAt && !time ? true : undefined}
              aria-describedby={errors.interviewAt ? 'interview-at-error' : undefined}
              onChange={(event) => {
                setTime(event.target.value)
                clearErrors()
              }}
            />
          </Field>
        </div>
        {/* The API has one value for the date and the time. */}
        {errors.interviewAt && (
          <p id="interview-at-error" className="text-destructive">
            {errors.interviewAt}
          </p>
        )}
      </div>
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
      <Field id="interview-summary" label="요약" error={errors.summary}>
        <Textarea
          id="interview-summary"
          rows={3}
          value={summary}
          placeholder="진행 방식, 참석자, 나눈 이야기 등"
          onChange={(event) => setSummary(event.target.value)}
        />
      </Field>
      <FormDialogActions submitLabel={interview ? '저장' : '추가'} isSaving={isSaving} message={message} />
    </form>
  )
}
