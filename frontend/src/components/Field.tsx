import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface FieldProps {
  /** The id of the control. Its error message gets the id `<id>-error`. */
  id: string
  label: string
  required?: boolean
  error?: string
  className?: string
  /** Shown below the error message. */
  footer?: ReactNode
  children: ReactNode
}

export function Field({ id, label, required = false, error, className, footer, children }: FieldProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span className="text-[13px] text-muted-foreground"> 필수</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-destructive">
          {error}
        </p>
      )}
      {footer}
    </div>
  )
}
