import * as React from 'react'

import { cn } from '@/lib/utils'

const CELL = 'border-t py-[17px] pr-3'

function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="overflow-x-auto">
      <table data-slot="table" className={cn('w-full text-left', className)} {...props} />
    </div>
  )
}

function TableHeader(props: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" {...props} />
}

function TableBody(props: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" {...props} />
}

function TableRow(props: React.ComponentProps<'tr'>) {
  return <tr data-slot="table-row" {...props} />
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn('pr-3 pb-3 text-[13px] font-normal text-muted-foreground', className)}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={cn(CELL, className)} {...props} />
}

/** Not part of shadcn/ui: the cell that names its row. */
function TableRowHead({ className, ...props }: React.ComponentProps<'th'>) {
  return <th data-slot="table-row-head" scope="row" className={cn(CELL, 'font-medium', className)} {...props} />
}

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead }
