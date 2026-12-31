import { useState } from 'react'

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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { apiPostText } from '@/lib/api'
import { formatTimestampWithTime } from '@/lib/date'
import { useAction } from '@/lib/useAction'

import type { BackupSummary, ChosenBackup } from './backup'

const ROWS = [
  { key: 'jobs', label: '공고', unit: '건' },
  { key: 'companies', label: '회사', unit: '곳' },
  { key: 'interviews', label: '면접', unit: '건' },
  { key: 'notes', label: '메모', unit: '건' },
] as const

interface RestoreDialogProps {
  /** The dialog is open while there is one. */
  backup: ChosenBackup | null
  /** What is stored now, once it is known. */
  current?: BackupSummary
  onBackup: () => Promise<void>
  onRestored: () => void
  onClose: () => void
  restoreFocus: () => void
}

/** Restoring replaces everything, so this shows what is lost and offers a backup first. */
export function RestoreDialog({ backup, current, onBackup, onRestored, onClose, restoreFocus }: RestoreDialogProps) {
  const [isBackedUp, setIsBackedUp] = useState(false)
  const backingUp = useAction()
  const restoring = useAction()
  const isBusy = backingUp.isRunning || restoring.isRunning
  const message = restoring.message ?? backingUp.message

  return (
    <AlertDialog open={backup !== null} onOpenChange={(open) => !open && !restoring.isRunning && onClose()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        {backup && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>백업 내용으로 복원할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                지금 있는 데이터가 {formatTimestampWithTime(backup.createdAt)}에 만든 백업의 내용으로 모두 바뀝니다. 복원한
                뒤에는 되돌릴 수 없으니 먼저 백업해 두세요.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>항목</TableHead>
                  <TableHead className="text-right">지금</TableHead>
                  <TableHead className="pr-0 text-right">백업</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ROWS.map(({ key, label, unit }) => (
                  <TableRow key={key}>
                    <TableRowHead className="py-2">{label}</TableRowHead>
                    <TableCell className="py-2 text-right">{current ? `${current[key]}${unit}` : '–'}</TableCell>
                    <TableCell className="py-2 pr-0 text-right">{`${backup.summary[key]}${unit}`}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
                  <Button variant="outline" size="lg" disabled={restoring.isRunning}>
                    취소
                  </Button>
                </AlertDialogCancel>
                <Button
                  variant="destructive"
                  size="lg"
                  disabled={isBusy}
                  onClick={() =>
                    restoring.run(async () => {
                      await apiPostText('/api/backup/restore', backup.text)
                      onRestored()
                    })
                  }
                >
                  {restoring.isRunning ? '복원하는 중' : '복원'}
                </Button>
              </div>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
