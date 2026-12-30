import type { ReactNode } from 'react'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { ApiError, apiDelete } from '@/lib/api'
import { useSave } from '@/lib/useSave'

interface DeleteDialogProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description: ReactNode
  /** The API path to delete. */
  path: string
  /** The dialog stays open until this removes it from the page. */
  onDeleted: () => void | Promise<void>
  /** Puts the focus back once the dialog is gone. */
  restoreFocus: () => void
}

export function DeleteDialog({ isOpen, onClose, restoreFocus, ...content }: DeleteDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        <DeleteDialogBody {...content} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

function DeleteDialogBody({
  title,
  description,
  path,
  onDeleted,
}: Pick<DeleteDialogProps, 'title' | 'description' | 'path' | 'onDeleted'>) {
  const { isSaving, message, save } = useSave()

  const handleDelete = () =>
    save(async () => {
      try {
        await apiDelete(path)
      } catch (error) {
        // It is already gone, which is what was asked for.
        if (!(error instanceof ApiError && error.status === 404)) throw error
      }
      await onDeleted()
    })

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </div>
      {message && (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <AlertDialogCancel asChild>
          <Button variant="outline" size="lg">
            취소
          </Button>
        </AlertDialogCancel>
        <Button variant="destructive" size="lg" disabled={isSaving} onClick={handleDelete}>
          삭제
        </Button>
      </div>
    </>
  )
}
