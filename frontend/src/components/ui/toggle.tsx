import * as React from 'react'
import { Toggle as TogglePrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

/** Looks like a tab with a line under it. */
function Toggle({ className, ...props }: React.ComponentProps<typeof TogglePrimitive.Root>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(
        'shrink-0 cursor-pointer rounded-t-sm border-b-2 border-transparent pb-3 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[state=on]:border-foreground data-[state=on]:font-semibold data-[state=on]:text-foreground',
        className,
      )}
      {...props}
    />
  )
}

export { Toggle }
