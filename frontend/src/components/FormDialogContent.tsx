import type { ComponentProps, ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

interface FormDialogContentProps extends Pick<ComponentProps<typeof DialogContent>, 'onCloseAutoFocus'> {
  title: string
  description: string
  children: ReactNode
}

export function FormDialogContent({ title, description, children, ...props }: FormDialogContentProps) {
  return (
    <DialogContent {...props}>
      <div className="flex flex-col gap-2.5">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </div>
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
      {message && (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg">
            취소
          </Button>
        </DialogClose>
        <Button type="submit" size="lg" disabled={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </>
  )
}
