import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { columnsOf, type JobColumn } from './useJobColumns'

interface JobColumnMenuProps {
  archived: boolean
  hidden: JobColumn[]
  onToggle: (column: JobColumn) => void
}

/** Chooses the columns of the list. The column of the job itself always stays. */
export function JobColumnMenu({ archived, hidden, onToggle }: JobColumnMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="px-3.5">
          <Icon path="M4 4h16v16H4zM10 4v16M15 4v16" />
          항목들
          <Icon path="M6 9l6 6 6-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-42">
        <DropdownMenuGroup aria-label="표시할 항목">
          {columnsOf(archived).map(({ column, label }) => (
            <DropdownMenuCheckboxItem
              key={column}
              checked={!hidden.includes(column)}
              onCheckedChange={() => onToggle(column)}
              // Keeps the menu open, to change several columns at once.
              onSelect={(event) => event.preventDefault()}
            >
              {label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
