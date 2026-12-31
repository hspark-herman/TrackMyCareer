import { cn } from '@/lib/utils'

import { STATUS_LABELS } from './labels'
import type { ApplicationStatus } from './types'

const DOT_CLASSES: Record<ApplicationStatus, string> = {
  SAVED: 'bg-status-saved',
  APPLIED: 'bg-status-applied',
  INTERVIEWING: 'bg-brand',
  OFFER: 'bg-success',
  REJECTED: 'bg-destructive',
  WITHDRAWN: 'bg-[#737373]',
}

/** In a list, the statuses in progress stand out and the results do not. */
const LIST_DOT_CLASSES = { ...DOT_CLASSES, OFFER: 'bg-foreground', REJECTED: 'bg-status-closed' }

export function StatusBadge({ status, inList = false }: { status: ApplicationStatus; inList?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-px text-xs font-medium whitespace-nowrap">
      <span className={cn('size-1.5 rounded-full', (inList ? LIST_DOT_CLASSES : DOT_CLASSES)[status])} />
      {STATUS_LABELS[status]}
    </span>
  )
}
