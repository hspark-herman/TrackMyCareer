import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** A line icon drawn from one path. It is decoration, so the text next to it has to say what it means. */
export function Icon({ path, className, ...props }: ComponentProps<'svg'> & { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <path d={path} />
    </svg>
  )
}

export const PLUS_ICON = 'M12 5v14M5 12h14'
