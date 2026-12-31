import { Checkbox } from '@/components/ui/checkbox'
import type { Reminders } from '@/features/interviews/types'

const LABELS: Record<keyof Reminders, string> = {
  before24h: '24시간 전',
  before1h: '1시간 전',
  before10m: '10분 전',
}

interface ReminderChoicesProps {
  value: Reminders
  onChange: (value: Reminders) => void
}

/** The times to be reminded of an interview. The caller names the group. */
export function ReminderChoices({ value, onChange }: ReminderChoicesProps) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {(Object.keys(LABELS) as (keyof Reminders)[]).map((name) => (
        <label key={name} className="inline-flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={value[name]}
            onCheckedChange={(checked) => onChange({ ...value, [name]: checked === true })}
          />
          {LABELS[name]}
        </label>
      ))}
    </div>
  )
}
