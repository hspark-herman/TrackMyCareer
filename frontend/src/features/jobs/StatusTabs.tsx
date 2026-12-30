import { cn } from '@/lib/utils'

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
          <button
            key={label}
            type="button"
            aria-pressed={status === selected}
            onClick={() => onSelect(status)}
            className={cn(
              'shrink-0 cursor-pointer rounded-t-sm border-b-2 pb-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              status === selected
                ? 'border-foreground font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
            {count !== undefined && ` ${count}`}
          </button>
        )
      })}
    </div>
  )
}
