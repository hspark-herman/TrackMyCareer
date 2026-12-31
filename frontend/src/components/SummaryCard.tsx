import type { ReactNode } from 'react'

import { Icon } from '@/components/Icon'
import { Skeleton } from '@/components/ui/skeleton'

interface SummaryCardProps {
  label: string
  /** A placeholder stands for a value that is not loaded. */
  value?: ReactNode
  description: ReactNode
  icon: string
}

/** One of the figures at the top of a page. */
export function SummaryCard({ label, value, description, icon }: SummaryCardProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">{label}</h2>
        <Icon path={icon} className="text-muted-foreground" />
      </div>
      {value === undefined ? (
        <span className="flex h-[37.5px] items-center">
          <Skeleton className="h-7 w-14" />
        </span>
      ) : (
        <span className="text-3xl leading-tight font-semibold tracking-[-0.025em] tabular-nums">{value}</span>
      )}
      <span className="text-[13px] text-muted-foreground">{description}</span>
    </div>
  )
}
