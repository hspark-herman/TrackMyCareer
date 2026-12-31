import { Toggle } from '@/components/ui/toggle'

import { STATUS_LABELS } from './labels'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobStatusCounts } from './types'

type Filter = ApplicationStatus | 'ALL' | 'ARCHIVED'

interface StatusTabsProps {
  status: ApplicationStatus | null
  archived: boolean
  /** The numbers are left out until the counts are loaded. */
  counts?: JobStatusCounts
  onSelect: (filter: { status: ApplicationStatus | null; archived: boolean }) => void
}

export function StatusTabs({ status, archived, counts, onSelect }: StatusTabsProps) {
  const selected: Filter = archived ? 'ARCHIVED' : (status ?? 'ALL')
  const tabs: { filter: Filter; label: string; count?: number }[] = [
    { filter: 'ALL', label: '전체', count: counts?.total },
    ...APPLICATION_STATUSES.map((name) => ({ filter: name, label: STATUS_LABELS[name], count: counts?.counts[name] })),
    { filter: 'ARCHIVED', label: '보관됨', count: counts?.archived },
  ]

  return (
    <div role="group" aria-label="상태 필터" className="flex gap-6 overflow-x-auto border-b">
      {tabs.map(({ filter, label, count }) => (
        <Toggle
          key={filter}
          pressed={filter === selected}
          // Pressing the selected one again keeps it selected.
          onPressedChange={() =>
            onSelect({ status: filter === 'ALL' || filter === 'ARCHIVED' ? null : filter, archived: filter === 'ARCHIVED' })
          }
        >
          {label}
          {count !== undefined && ` ${count}`}
        </Toggle>
      ))}
    </div>
  )
}
