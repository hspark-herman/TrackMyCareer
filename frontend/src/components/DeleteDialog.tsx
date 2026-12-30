import type { ReactNode } from 'react'

import { Alert } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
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
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      {message && <Alert>{message}</Alert>}
      <AlertDialogFooter>
        <AlertDialogCancel asChild>
          <Button variant="outline" size="lg">
            취소
          </Button>
        </AlertDialogCancel>
        <Button variant="destructive" size="lg" disabled={isSaving} onClick={handleDelete}>
          삭제
        </Button>
      </AlertDialogFooter>
    </>
  )
}
