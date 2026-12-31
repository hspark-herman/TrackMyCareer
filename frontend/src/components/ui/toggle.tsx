import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Toggle as TogglePrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

const toggleVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      variant: {
        /** A tab with a line under it. */
        underline:
          'rounded-t-sm border-b-2 border-transparent pb-3 text-muted-foreground hover:text-foreground focus-visible:ring-inset data-[state=on]:border-foreground data-[state=on]:font-semibold data-[state=on]:text-foreground',
        /** One part of a gray bar. The selected part is white. */
        segment:
          'h-[30px] rounded-[6px] px-2.5 font-medium text-[#5c5c5c] focus-visible:ring-inset data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_3px_rgb(0_0_0/.12)]',
        /** A button that turns black. */
        button:
          'h-9 gap-2 rounded-md border border-input bg-background px-3.5 font-medium hover:bg-accent focus-visible:ring-offset-2 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground',
      },
    },
    defaultVariants: { variant: 'underline' },
  },
)

function Toggle({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return <TogglePrimitive.Root data-slot="toggle" className={cn(toggleVariants({ variant }), className)} {...props} />
}

export { Toggle }
