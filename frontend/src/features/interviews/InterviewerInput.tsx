import { useState, type KeyboardEvent } from 'react'

import { Icon } from '@/components/Icon'
import { OptionSelect } from '@/components/OptionSelect'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { InterviewFormValues } from './interviewFormValues'
import { ROLES } from './labels'
import { toInterviewerName } from './linkedIn'

type Interviewers = InterviewFormValues['interviewers']

interface InterviewerInputProps {
  /** The id of the Field around it. */
  id: string
  value: Interviewers
  onValueChange: (value: Interviewers) => void
  isInvalid: boolean
}

/** A text box that turns each name into a chip with a role. */
export function InterviewerInput({ id, value, onValueChange, isInvalid }: InterviewerInputProps) {
  const [text, setText] = useState('')

  function add() {
    const name = toInterviewerName(text)
    if (name) onValueChange([...value, { name, role: '' }])
    setText('')
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Enter also ends the writing of a Korean syllable, which is not finished yet.
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      // It would submit the form.
      event.preventDefault()
      add()
    } else if (event.key === 'Backspace' && !text) {
      onValueChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cn(
        'flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-input px-1.5 py-[5px] shadow-xs has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring',
        isInvalid && 'border-destructive',
      )}
    >
      {value.map(({ name, role }, index) => (
        <span key={index} className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-muted px-1">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#dcdcdc] text-[11px] font-medium text-[#404040]"
          >
            {[...name][0]}
          </span>
          <span className="truncate font-medium">{name}</span>
          <OptionSelect
            aria-label={`${name} 역할`}
            className="h-[22px] w-auto rounded-full px-2 text-xs text-[#404040] shadow-none"
            value={role}
            onValueChange={(next) =>
              onValueChange(value.map((person, other) => (other === index ? { ...person, role: next } : person)))
            }
            options={[...new Set([...ROLES, role].filter(Boolean))].map((option) => ({ value: option, label: option }))}
            placeholder="역할 선택"
            isClearable
          />
          <Button
            type="button"
            variant="ghost"
            aria-label={`${name} 빼기`}
            className="size-6 rounded-full p-0 text-muted-foreground hover:bg-border"
            onClick={() => onValueChange(value.filter((_, other) => other !== index))}
          >
            <Icon path="M7 7l10 10M17 7L7 17" className="size-3" />
          </Button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        maxLength={255}
        placeholder="이름 입력 후 Enter"
        aria-invalid={isInvalid || undefined}
        aria-describedby={isInvalid ? `${id}-error` : `${id}-hint`}
        className="h-8 min-w-0 flex-[1_1_160px] bg-transparent px-1.5 outline-none placeholder:text-[#6b6b6b]"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        // A name that was typed but not entered would be lost when saving.
        onBlur={add}
      />
    </div>
  )
}
