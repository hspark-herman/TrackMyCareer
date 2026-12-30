import * as React from 'react'

import { cn } from '@/lib/utils'

const CONTROL =
  'w-full rounded-lg border border-input bg-background px-3.5 text-[15px] outline-none placeholder:text-[#6b6b6b] focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(CONTROL, 'h-11', className)} {...props} />
}

function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return <select data-slot="select" className={cn(CONTROL, 'h-11', className)} {...props} />
}

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(CONTROL, 'resize-y py-3 leading-[1.6]', className)} {...props} />
}

export { Input, Select, Textarea }
