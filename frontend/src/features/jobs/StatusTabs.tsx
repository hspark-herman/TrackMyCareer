import { Toggle } from '@/components/ui/toggle'

import { STATUS_LABELS } from './labels'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobStatusCounts } from './types'

interface StatusTabsProps {
  selected: ApplicationStatus | null
  /** The numbers are left out until the counts are loaded. */
  counts?: JobStatusCounts
  onSelect: (status: ApplicationStatus | null) => void
}

export function StatusTabs({ selected, counts, onSelect }: StatusTabsProps) {
  return (
    <div role="group" aria-label="상태 필터" className="flex gap-6 overflow-x-auto border-b">
      {[null, ...APPLICATION_STATUSES].map((status) => {
        const label = status ? STATUS_LABELS[status] : '전체'
        const count = status ? counts?.counts[status] : counts?.total
        return (
          // Pressing the selected one again keeps it selected.
          <Toggle key={label} pressed={status === selected} onPressedChange={() => onSelect(status)}>
            {label}
            {count !== undefined && ` ${count}`}
          </Toggle>
        )
      })}
    </div>
  )
}
