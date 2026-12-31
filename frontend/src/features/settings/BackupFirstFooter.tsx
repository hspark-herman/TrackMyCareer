import { useState } from 'react'

import { Alert } from '@/components/ui/alert'
import { AlertDialogCancel, AlertDialogFooter } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useAction } from '@/lib/useAction'

interface BackupFirstFooterProps {
  onBackup: () => Promise<void>
  /** Runs what cannot be undone. The dialog must not close meanwhile. */
  action: ReturnType<typeof useAction>
  onConfirm: () => Promise<void>
  isLocked?: boolean
  label: string
  /** Shown instead of the label while it runs. */
  runningLabel: string
}

/** The end of a dialog for what cannot be undone: a backup, and the buttons to cancel and to confirm. */
export function BackupFirstFooter({ onBackup, action, onConfirm, isLocked, label, runningLabel }: BackupFirstFooterProps) {
  const [isBackedUp, setIsBackedUp] = useState(false)
  const backingUp = useAction()
  const isBusy = backingUp.isRunning || action.isRunning
  const message = action.message ?? backingUp.message

  return (
    <>
      {message && <Alert>{message}</Alert>}
      <AlertDialogFooter className="flex-wrap justify-between">
        <Button
          variant="outline"
          size="lg"
          disabled={isBusy}
          onClick={() =>
            backingUp.run(async () => {
              await onBackup()
              setIsBackedUp(true)
            })
          }
        >
          {isBackedUp ? '백업했습니다' : '먼저 백업하기'}
        </Button>
        <div className="flex gap-2">
          <AlertDialogCancel asChild>
            <Button variant="outline" size="lg" disabled={action.isRunning}>
              취소
            </Button>
          </AlertDialogCancel>
          <Button variant="destructive" size="lg" disabled={isBusy || isLocked} onClick={() => action.run(onConfirm)}>
            {action.isRunning ? runningLabel : label}
          </Button>
        </div>
      </AlertDialogFooter>
    </>
  )
}
