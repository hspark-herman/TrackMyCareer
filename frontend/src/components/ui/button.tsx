import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:bg-[#ebebeb] disabled:text-[#6b6b6b]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/85',
        outline: 'border border-button-border bg-background hover:bg-accent',
        destructive: 'bg-destructive text-primary-foreground hover:bg-destructive/85',
        ghost: 'font-normal hover:bg-accent',
        link: 'font-normal text-brand hover:underline',
      },
      size: {
        default: 'h-[38px] px-[18px]',
        sm: 'h-8 px-3 text-[13px] font-normal',
        lg: 'h-10 px-5',
        icon: 'h-9 min-w-9 px-1 font-normal',
        'icon-sm': 'size-8',
        link: 'h-auto rounded-sm p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button }
