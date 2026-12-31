import * as React from 'react'

import { cn } from '@/lib/utils'

function Badge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn('inline-flex rounded-md bg-muted px-2 text-xs leading-5 font-medium text-primary', className)}
      {...props}
    />
  )
}

export { Badge }
