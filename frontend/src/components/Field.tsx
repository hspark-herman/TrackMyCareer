import type { ReactNode } from 'react'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FieldProps {
  /** The id of the control. Its label gets the id `<id>-label`, its error `<id>-error`, and its hint `<id>-hint`. */
  id: string
  label: string
  required?: boolean
  /** Says that the field may stay empty, for forms that mix both kinds. */
  optional?: boolean
  /** Shown across from the label. */
  action?: ReactNode
  error?: string
  /** Shown while there is no error. */
  hint?: string
  className?: string
  /** Shown below the error message. */
  footer?: ReactNode
  children: ReactNode
}

export function Field({
  id,
  label,
  required = false,
  optional = false,
  action,
  error,
  hint,
  className,
  footer,
  children,
}: FieldProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex min-h-[21px] items-center justify-between gap-2">
        <Label id={`${id}-label`} htmlFor={id} className="font-medium">
          {label}
          {required && (
            <span aria-hidden="true" className="text-destructive">
              {' '}
              *
            </span>
          )}
          {optional && <span className="text-[13px] font-normal text-muted-foreground"> 선택</span>}
        </Label>
        {action}
      </div>
      {children}
      <FieldError id={id} error={error} />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[13px] leading-5 wrap-anywhere text-muted-foreground">
          {hint}
        </p>
      )}
      {footer}
    </div>
  )
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null
  return (
    <p id={`${id}-error`} className="text-destructive">
      {error}
    </p>
  )
}
