import type { ComponentProps, ReactNode } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface FormDialogContentProps extends Pick<ComponentProps<typeof DialogContent>, 'onCloseAutoFocus'> {
  title: string
  description: string
  children: ReactNode
}

export function FormDialogContent({ title, description, children, ...props }: FormDialogContentProps) {
  return (
    <DialogContent {...props}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {children}
    </DialogContent>
  )
}

/** The error message and buttons at the end of a form in a dialog. */
export function FormDialogActions({
  submitLabel,
  isSaving,
  message,
}: {
  submitLabel: string
  isSaving: boolean
  message?: string
}) {
  return (
    <>
      {message && <Alert>{message}</Alert>}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg">
            취소
          </Button>
        </DialogClose>
        <Button type="submit" size="lg" disabled={isSaving}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </>
  )
}
