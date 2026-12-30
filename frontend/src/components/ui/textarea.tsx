import * as React from 'react'

import { cn } from '@/lib/utils'

import { CONTROL } from './control-styles'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(CONTROL, 'resize-y py-3 leading-[1.6]', className)} {...props} />
}

export { Textarea }
