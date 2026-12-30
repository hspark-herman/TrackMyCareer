import { cn } from '@/lib/utils'

import { STATUS_LABELS } from './labels'
import type { ApplicationStatus } from './types'

const DOT_CLASSES: Record<ApplicationStatus, string> = {
  SAVED: 'bg-status-saved',
  APPLIED: 'bg-status-applied',
  INTERVIEWING: 'bg-brand',
  OFFER: 'bg-foreground',
  REJECTED: 'bg-status-closed',
  // A hollow dot tells it apart from REJECTED.
  WITHDRAWN: 'border border-status-closed',
}

export function StatusLabel({ status }: { status: ApplicationStatus }) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn('size-2 shrink-0 rounded-full', DOT_CLASSES[status])} />
      {STATUS_LABELS[status]}
    </span>
  )
}
