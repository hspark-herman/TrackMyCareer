import { useId, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface CardProps {
  title: string
  /** Shown next to the title. */
  count?: number
  action?: ReactNode
  className?: string
  children: ReactNode
}

/** A titled box with an optional count and button. */
export function Card({ title, count, action, className, children }: CardProps) {
  const id = useId()

  return (
    <section
      aria-labelledby={id}
      className={cn('flex min-w-0 flex-col gap-3 rounded-xl border bg-card px-6 py-5 shadow-xs', className)}
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 id={id} className="text-base font-semibold">
            {title}
          </h2>
          {count !== undefined && (
            <span className="rounded-full bg-[#f0f0f0] px-2 text-xs leading-[22px] font-medium">{count}개</span>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
