import * as React from 'react'

import { cn } from '@/lib/utils'

/** A gray shape in the place of content that is still loading. The caller sets its size. */
function Skeleton({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('block h-3.5 max-w-full animate-pulse rounded-[6px] bg-[#ebebeb] motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

export { Skeleton }
