import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'
import { Button } from './ui/button'

interface LeaveDialogProps {
  isOpen: boolean
  /** What the form is about, such as 공고. */
  noun: string
  /** The name of what is being written, or empty while it has none. */
  name: string
  isSaving: boolean
  onStay: () => void
  onDiscard: () => void
  onSave: () => void
  /** Called when the dialog is gone. Preventing the event keeps the focus from going back to where it was. */
  onClosed: (event: Event) => void
}

/** Asks what to do with unsaved changes before leaving a form. */
export function LeaveDialog({ isOpen, noun, name, isSaving, onStay, onDiscard, onSave, onClosed }: LeaveDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onStay()}>
      <AlertDialogContent onCloseAutoFocus={onClosed}>
        <AlertDialogHeader>
          <AlertDialogTitle>저장하지 않고 나갈까요?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong className="font-medium text-foreground">{name || '작성 중인'}</strong> {noun}에 저장하지 않은 변경이
            있습니다. 지금 나가면 변경한 내용이 사라집니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-wrap justify-between">
          <Button variant="outline" size="lg" className="text-destructive" disabled={isSaving} onClick={onDiscard}>
            저장 안 함
          </Button>
          <div className="flex gap-2">
            <AlertDialogCancel asChild>
              <Button variant="outline" size="lg" disabled={isSaving}>
                계속 수정
              </Button>
            </AlertDialogCancel>
            <Button size="lg" disabled={isSaving} onClick={onSave}>
              저장하고 나가기
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
