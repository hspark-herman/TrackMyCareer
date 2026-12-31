import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { apiPostText } from '@/lib/api'
import { formatTimestampWithTime } from '@/lib/date'
import { useAction } from '@/lib/useAction'

import type { BackupSummary, ChosenBackup } from './backup'
import { BackupFirstFooter } from './BackupFirstFooter'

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
  const restoring = useAction()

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
            <BackupFirstFooter
              onBackup={onBackup}
              action={restoring}
              onConfirm={async () => {
                await apiPostText('/api/backup/restore', backup.text)
                onRestored()
              }}
              label="복원"
              runningLabel="복원하는 중"
            />
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
