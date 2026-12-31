import type { ComponentProps } from 'react'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** Stands for the empty value, which Radix UI does not allow on an item. */
const NONE = '__none__'

interface OptionSelectProps
  extends Pick<ComponentProps<typeof SelectTrigger>, 'id' | 'className' | 'aria-label' | 'aria-required' | 'aria-invalid' | 'aria-describedby'> {
  /** Empty when nothing is selected. */
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  /** Shown while nothing is selected. */
  placeholder: string
  /** Adds the placeholder as a choice, which selects nothing. */
  isClearable?: boolean
  /** Puts that choice before the others. */
  isEmptyFirst?: boolean
  /** Shown in the list when it has no options. */
  emptyMessage?: string
}

export function OptionSelect({
  value,
  onValueChange,
  options,
  placeholder,
  isClearable = false,
  isEmptyFirst = false,
  emptyMessage,
  ...triggerProps
}: OptionSelectProps) {
  const selected = options.find((option) => option.value === value)
  const emptyChoice = isClearable && <SelectItem value={NONE}>{placeholder}</SelectItem>

  return (
    <Select
      value={value || (isClearable ? NONE : '')}
      onValueChange={(next) => onValueChange(next === NONE ? '' : next)}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue placeholder={placeholder}>{selected?.label ?? placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {isEmptyFirst && emptyChoice}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
        {!isEmptyFirst && emptyChoice}
        {options.length === 0 && emptyMessage && (
          <p className="px-2.5 py-1.5 text-muted-foreground">{emptyMessage}</p>
        )}
      </SelectContent>
    </Select>
  )
}
