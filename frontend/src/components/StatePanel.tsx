import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { Icon } from './Icon'

interface StatePanelProps {
  icon: string
  title: string
  /** 1 when the panel stands for the whole page. */
  level?: 1 | 2
  description: ReactNode
  isError?: boolean
  /** Shown above the buttons. */
  details?: ReactNode
  /** Buttons that lead on from here. */
  actions?: ReactNode
}

/** Fills the place of content that cannot be shown, says why, and offers what to do. */
export function StatePanel({ icon, title, level = 1, description, isError = false, details, actions }: StatePanelProps) {
  const Heading = level === 1 ? 'h1' : 'h2'

  return (
    <section
      role={isError ? 'alert' : level === 2 ? 'status' : undefined}
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border bg-card px-6 text-center shadow-xs',
        level === 1 ? 'py-30' : 'py-20',
      )}
    >
      <span
        className={cn(
          'mb-2 flex size-10 items-center justify-center rounded-lg',
          isError ? 'bg-[#fef2f2] text-destructive' : 'bg-muted',
        )}
      >
        <Icon path={icon} className="size-5" />
      </span>
      <Heading className="text-lg leading-[1.4] font-semibold tracking-[-0.01em] wrap-anywhere">{title}</Heading>
      <p className="max-w-[440px] leading-[1.6] text-balance text-muted-foreground">{description}</p>
      {details}
      {actions && <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>}
    </section>
  )
}
