import * as React from 'react'

import { cn } from '@/lib/utils'

import { CONTROL } from './control-styles'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(CONTROL, 'h-11', className)} {...props} />
}

export { Input }
