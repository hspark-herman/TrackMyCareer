import { Fragment, type ReactNode } from 'react'

import { ARCHIVE_ICON, Icon } from '@/components/Icon'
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
  const tabs: { filter: Filter; label: ReactNode; count?: number }[] = [
    { filter: 'ALL', label: '전체', count: counts?.total },
    ...APPLICATION_STATUSES.map((name) => ({ filter: name, label: STATUS_LABELS[name], count: counts?.counts[name] })),
    {
      filter: 'ARCHIVED',
      label: (
        <>
          <Icon path={ARCHIVE_ICON} className="mr-0.5 size-3.5" />
          보관됨
        </>
      ),
      count: counts?.archived,
    },
  ]

  return (
    <div
      role="group"
      aria-label="상태 필터"
      className="flex max-w-full gap-0.5 self-start overflow-x-auto rounded-[9px] bg-muted p-[3px]"
    >
      {tabs.map(({ filter, label, count }) => (
        <Fragment key={filter}>
          {filter === 'ARCHIVED' && <span aria-hidden="true" className="mx-1 my-1.5 w-px shrink-0 bg-input" />}
          <Toggle
            variant="segment"
            className="gap-1"
            pressed={filter === selected}
            // Pressing the selected one again keeps it selected.
            onPressedChange={() =>
              onSelect({ status: filter === 'ALL' || filter === 'ARCHIVED' ? null : filter, archived: filter === 'ARCHIVED' })
            }
          >
            {/* The space is for screen readers. The gap is what is seen. */}
            {label} {count !== undefined && <span className="font-normal tabular-nums">{count}</span>}
          </Toggle>
        </Fragment>
      ))}
    </div>
  )
}
