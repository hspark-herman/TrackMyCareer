import { Fragment, type ReactNode } from 'react'

import { ARCHIVE_ICON, Icon, PEN_ICON } from '@/components/Icon'
import { Toggle } from '@/components/ui/toggle'

import { STATUS_LABELS } from './labels'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobStatusCounts } from './types'
import type { JobListParams } from './useJobListParams'

type Filter = ApplicationStatus | 'ALL' | 'ARCHIVED' | 'DRAFTS'
type Selection = Pick<JobListParams, 'status' | 'archived' | 'drafts'>

interface StatusTabsProps extends Selection {
  /** The numbers are left out until the counts are loaded. */
  counts?: JobStatusCounts
  draftCount?: number
  onSelect: (filter: Selection) => void
}

export function StatusTabs({ status, archived, drafts, counts, draftCount, onSelect }: StatusTabsProps) {
  const selected: Filter = drafts ? 'DRAFTS' : archived ? 'ARCHIVED' : (status ?? 'ALL')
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
    {
      filter: 'DRAFTS',
      label: (
        <>
          <Icon path={PEN_ICON} className="mr-0.5 size-3.5" />
          임시 저장
        </>
      ),
      count: draftCount,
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
              onSelect({
                status: APPLICATION_STATUSES.find((name) => name === filter) ?? null,
                archived: filter === 'ARCHIVED',
                drafts: filter === 'DRAFTS',
              })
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
