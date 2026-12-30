import * as React from 'react'
import { DayPicker, type DayButton, type DropdownProps } from 'react-day-picker'
import { ko } from 'react-day-picker/locale/ko'

import { cn } from '@/lib/utils'

import { Button } from './button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

/** Shows one month in Korean, for picking a single date. Set `startMonth` and `endMonth`: by default it ends this year. */
function Calendar({ className, ...props }: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      data-slot="calendar"
      locale={ko}
      captionLayout="dropdown"
      formatters={{ formatYearDropdown: (date) => `${date.getFullYear()}년` }}
      showOutsideDays
      className={cn('w-fit', className)}
      classNames={{
        months: 'relative',
        month: 'flex flex-col gap-2',
        nav: 'absolute inset-x-0 top-0 flex justify-between',
        // Above the nav, which spans the whole row.
        month_caption: 'relative flex h-9 items-center justify-center',
        dropdowns: 'flex items-center',
        weekday: 'size-9 text-[13px] font-normal text-muted-foreground',
        day: 'group/day p-0 text-center',
        outside: 'text-muted-foreground',
        today: 'font-semibold text-brand',
      }}
      components={{
        PreviousMonthButton: CalendarPreviousButton,
        NextMonthButton: CalendarNextButton,
        Dropdown: CalendarDropdown,
        DayButton: CalendarDayButton,
      }}
      {...props}
    />
  )
}

function CalendarPreviousButton({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <Button variant="ghost" size="icon" className={cn('z-10', className)} {...props}>
      <Chevron path="M15 5l-7 7 7 7" />
    </Button>
  )
}

function CalendarNextButton({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <Button variant="ghost" size="icon" className={cn('z-10', className)} {...props}>
      <Chevron path="M9 5l7 7-7 7" />
    </Button>
  )
}

/** Picks the year or the month. */
function CalendarDropdown({ options = [], value, onChange, disabled, 'aria-label': label }: DropdownProps) {
  return (
    <Select
      value={String(value)}
      disabled={disabled}
      // DayPicker expects the event of a native select, and reads only its value.
      onValueChange={(next) => onChange?.({ target: { value: next } } as React.ChangeEvent<HTMLSelectElement>)}
    >
      <SelectTrigger
        aria-label={label}
        className="h-9 w-auto gap-1 rounded-full border-0 bg-transparent px-2 text-sm font-semibold hover:bg-accent"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="w-auto min-w-24">
        {options.map((option) => (
          <SelectItem key={option.value} value={String(option.value)} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function CalendarDayButton({ day, modifiers, className, ...props }: React.ComponentProps<typeof DayButton>) {
  const ref = React.useRef<HTMLButtonElement>(null)

  // The arrow keys move the focus by changing this modifier.
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
      variant={modifiers.selected ? 'default' : 'ghost'}
      size="icon"
      data-day={day.isoDate}
      className={cn('[font-weight:inherit] focus-visible:ring-offset-0', className)}
      {...props}
    />
  )
}

function Chevron({ path }: { path: string }) {
  return (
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
    >
      <path d={path} />
    </svg>
  )
}

export { Calendar }
