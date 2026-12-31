import type { ReactNode } from 'react'

import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

interface SettingsRowProps {
  title: string
  description: string
  error?: string
  /** For what deletes data. */
  isDestructive?: boolean
  className?: string
  /** What can be done, across from the text. */
  children: ReactNode
}

export function SettingsRow({ title, description, error, isDestructive, className, children }: SettingsRowProps) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5', className)}>
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <h3 className={cn('font-medium', isDestructive && 'text-destructive')}>{title}</h3>
        <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
        {error && <Alert className="text-[13px]">{error}</Alert>}
      </div>
      {children}
    </div>
  )
}
