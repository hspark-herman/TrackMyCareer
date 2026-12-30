import * as React from 'react'

import { cn } from '@/lib/utils'

import { Button } from './button'

function Pagination(props: React.ComponentProps<'nav'>) {
  return <nav data-slot="pagination" {...props} />
}

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="pagination-content" className={cn('flex gap-1', className)} {...props} />
}

function PaginationItem(props: React.ComponentProps<'li'>) {
  return <li data-slot="pagination-item" {...props} />
}

/** A button instead of shadcn/ui's link, because the page is changed by a callback. */
function PaginationButton({ isActive = false, ...props }: React.ComponentProps<typeof Button> & { isActive?: boolean }) {
  return (
    <Button
      data-slot="pagination-button"
      type="button"
      variant={isActive ? 'default' : 'ghost'}
      size="icon"
      aria-current={isActive ? 'page' : undefined}
      {...props}
    />
  )
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden="true"
      className={cn('flex h-9 w-6 items-center justify-center', className)}
      {...props}
    >
      …
    </span>
  )
}

export { Pagination, PaginationButton, PaginationContent, PaginationEllipsis, PaginationItem }
