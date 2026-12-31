import { useState, type ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { CONTROL } from '@/components/ui/control-styles'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatFullDate, parseDate, toApiDate } from '@/lib/date'
import { useSettings } from '@/lib/useSettings'
import { cn } from '@/lib/utils'

/** The years to choose from, counted from this year. */
const YEARS_BACK = 10
const YEARS_AHEAD = 5

interface DatePickerProps extends Pick<ComponentProps<'button'>, 'aria-invalid' | 'aria-describedby'> {
  /** The id of the Field around it. */
  id: string
  /** An API date (yyyy-MM-dd), or empty when no date is picked. */
  value: string
  onValueChange: (value: string) => void
  /** Adds a button that removes the date. */
  isClearable?: boolean
}

export function DatePicker({ id, value, onValueChange, isClearable = false, ...triggerProps }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { settings } = useSettings()
  const selected = value ? parseDate(value) : undefined

  const thisYear = new Date().getFullYear()
  // A saved date can be outside the usual years.
  const firstYear = Math.min(thisYear - YEARS_BACK, selected?.getFullYear() ?? thisYear)
  const lastYear = Math.max(thisYear + YEARS_AHEAD, selected?.getFullYear() ?? thisYear)

  function pick(next: string) {
    onValueChange(next)
    setIsOpen(false)
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        id={id}
        // The label alone would hide the date from screen readers.
        aria-labelledby={`${id}-label ${id}-value`}
        className={cn(CONTROL, 'flex h-9 cursor-pointer items-center justify-between gap-2 text-left')}
        {...triggerProps}
      >
        <span id={`${id}-value`} className={cn('truncate', !value && 'text-[#6b6b6b]')}>
          {value ? formatFullDate(value) : '날짜 선택'}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 text-muted-foreground"
        >
          <path d="M4 5h16v16H4zM4 10h16M8 2v5M16 2v5" />
        </svg>
      </PopoverTrigger>
      <PopoverContent aria-labelledby={`${id}-label`} className="flex flex-col gap-2">
        <Calendar
          mode="single"
          // Picking the selected date again keeps it.
          required
          autoFocus
          weekStartsOn={settings.weekStart === 'MONDAY' ? 1 : 0}
          selected={selected}
          defaultMonth={selected}
          startMonth={new Date(firstYear, 0)}
          endMonth={new Date(lastYear, 11)}
          onSelect={(date) => pick(toApiDate(date))}
        />
        {isClearable && value && (
          <Button type="button" variant="outline" size="sm" className="self-end" onClick={() => pick('')}>
            날짜 지우기
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
