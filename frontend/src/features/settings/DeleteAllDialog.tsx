import { useState } from 'react'

import { Field } from '@/components/Field'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { apiDelete } from '@/lib/api'
import { forgetAllUnsaved } from '@/lib/unsavedInput'
import { useAction } from '@/lib/useAction'

import { BackupFirstFooter } from './BackupFirstFooter'

/** The server asks for it, too. */
const CONFIRMATION = '모두 삭제'

interface DeleteAllDialogProps {
  isOpen: boolean
  /** How much is stored, once it is known. */
  counts?: string
  onBackup: () => Promise<void>
  onDeleted: () => void | Promise<void>
  onClose: () => void
  restoreFocus: () => void
}

export function DeleteAllDialog({ isOpen, counts, onBackup, onDeleted, onClose, restoreFocus }: DeleteAllDialogProps) {
  const deleting = useAction()
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && !deleting.isRunning && onClose()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        <DeleteAllBody counts={counts} onBackup={onBackup} onDeleted={onDeleted} deleting={deleting} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface DeleteAllBodyProps extends Pick<DeleteAllDialogProps, 'counts' | 'onBackup' | 'onDeleted'> {
  deleting: ReturnType<typeof useAction>
}

/** Its own component, so that what was typed is gone when the dialog opens again. */
function DeleteAllBody({ counts, onBackup, onDeleted, deleting }: DeleteAllBodyProps) {
  const [text, setText] = useState('')

  async function deleteAll() {
    await apiDelete(`/api/data?${new URLSearchParams({ confirmation: text.trim() })}`)
    forgetAllUnsaved()
    await onDeleted()
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>모든 데이터를 삭제할까요?</AlertDialogTitle>
        <AlertDialogDescription>
          {counts ?? '공고, 회사, 면접, 메모'}
          {counts ? '과' : '와'} 작성 중인 항목이 모두 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없으니 먼저 백업해 두세요. 설정은
          그대로 남습니다.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <Field id="confirmation" label={`계속하려면 '${CONFIRMATION}'를 입력하세요`}>
        <Input
          id="confirmation"
          autoComplete="off"
          value={text}
          disabled={deleting.isRunning}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>
      <BackupFirstFooter
        onBackup={onBackup}
        action={deleting}
        onConfirm={deleteAll}
        isLocked={text.trim() !== CONFIRMATION}
        label="삭제"
        runningLabel="삭제하는 중"
      />
    </>
  )
}
