import * as React from 'react'

import { cn } from '@/lib/utils'

function Badge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn('rounded-full bg-[#f0f0f0] px-2 py-px text-[13px] text-[#5a5a5a]', className)}
      {...props}
    />
  )
}

export { Badge }
