import * as React from 'react'

import { cn } from '@/lib/utils'

/** An error message, which screen readers announce. */
function Alert({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert" role="alert" className={cn('text-destructive', className)} {...props} />
}

export { Alert }
