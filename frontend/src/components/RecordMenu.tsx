import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'

import { DeleteDialog } from '@/components/DeleteDialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface RecordMenuProps {
  label: string
  /** The address of the form, or what opens it in a dialog. That dialog takes the focus. */
  edit: string | (() => void)
  deletion: {
    title: string
    description: ReactNode
    /** The API path to delete. */
    path: string
    /** The dialog stays open until this removes the record from the page. */
    onDeleted: () => void
  }
  buttonRef?: RefObject<HTMLButtonElement | null>
  /** Gets the focus after the record was deleted, together with this menu. */
  fallbackFocus: RefObject<HTMLElement | null>
  className?: string
}

/** The menu of an interview or a note in a list, with ways to edit and delete it. */
export function RecordMenu({ label, edit, deletion, buttonRef, fallbackFocus, className }: RecordMenuProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const ownRef = useRef<HTMLButtonElement>(null)
  const button = buttonRef ?? ownRef
  const isOpeningDialog = useRef(false)

  function openDialog(open: () => void) {
    isOpeningDialog.current = true
    open()
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={button}
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            className={`text-muted-foreground data-[state=open]:bg-accent ${className ?? ''}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            // Leave the focus to the dialog that is opening.
            if (isOpeningDialog.current) event.preventDefault()
            isOpeningDialog.current = false
          }}
        >
          {typeof edit === 'string' ? (
            <DropdownMenuItem asChild>
              <Link to={edit}>수정</Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => openDialog(edit)}>수정</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => openDialog(() => setIsDeleting(true))} className="text-destructive">
            삭제
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        {...deletion}
        restoreFocus={() => (button.current ?? fallbackFocus.current)?.focus({ preventScroll: true })}
      />
    </>
  )
}
