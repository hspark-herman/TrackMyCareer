import { useRef, useState, type ReactNode, type RefObject } from 'react'

import { DeleteDialog } from '@/components/DeleteDialog'
import { ErrorNotice } from '@/components/ErrorNotice'
import { FormDialogContent } from '@/components/FormDialogContent'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface RecordTexts {
  date: string
  body: ReactNode
  menuLabel: string
  deleteDescription: ReactNode
}

interface RecordSectionProps<T extends { id: number }> {
  /** What a record is called, such as 면접. */
  name: string
  /** The object particle for the name: 을 or 를. */
  particle: '을' | '를'
  /** The API path of the collection. */
  path: string
  /** Shown under the title of the add and edit dialogs. */
  jobName: string
  records: { data?: T[]; error?: string; retry: () => void }
  describe: (record: T) => RecordTexts
  /** Renders the form for a new record, or for the given one. */
  renderForm: (record: T | null, onSaved: () => void) => ReactNode
}

/** A list of a job's interviews or notes, with dialogs to add, edit, and delete them. */
export function RecordSection<T extends { id: number }>(props: RecordSectionProps<T>) {
  const { name, jobName, records, renderForm } = props
  const [isAdding, setIsAdding] = useState(false)
  const addButton = useRef<HTMLButtonElement>(null)

  return (
    <section className="flex flex-col gap-3">
      <div className="flex min-h-8 items-center justify-between">
        <h2 className="text-base font-semibold tracking-[-0.01em]">{name}</h2>
        <Dialog open={isAdding} onOpenChange={setIsAdding}>
          <DialogTrigger asChild>
            <Button ref={addButton} variant="outline" size="sm">
              {name} 추가
            </Button>
          </DialogTrigger>
          <FormDialogContent title={`${name} 추가`} description={jobName}>
            {renderForm(null, () => {
              setIsAdding(false)
              records.retry()
            })}
          </FormDialogContent>
        </Dialog>
      </div>
      {records.error && <ErrorNotice message={records.error} onRetry={records.retry} />}
      {records.data?.length === 0 && (
        <p className="border-t py-[13px] text-muted-foreground">아직 등록한 {name}
          {props.particle === '을' ? '이' : '가'} 없습니다.
        </p>
      )}
      {records.data && records.data.length > 0 && (
        <ul>
          {records.data.map((record) => (
            <RecordRow key={record.id} {...props} record={record} addButton={addButton} />
          ))}
        </ul>
      )}
    </section>
  )
}

function RecordRow<T extends { id: number }>({
  name,
  particle,
  path,
  jobName,
  records,
  describe,
  renderForm,
  record,
  addButton,
}: RecordSectionProps<T> & { record: T; addButton: RefObject<HTMLButtonElement | null> }) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const isOpeningDialog = useRef(false)
  const { date, body, menuLabel, deleteDescription } = describe(record)

  function open(next: 'edit' | 'delete') {
    isOpeningDialog.current = true
    setDialog(next)
  }

  // The menu button is gone after its record was deleted.
  const restoreFocus = () => (menuButton.current ?? addButton.current)?.focus()

  return (
    <li className="flex gap-4 border-t py-[13px]">
      <span className="w-[72px] shrink-0 text-muted-foreground">{date}</span>
      <span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap">{body}</span>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          ref={menuButton}
          aria-label={menuLabel}
          className="-my-[5px] flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            // Leave the focus to the dialog that is opening.
            if (isOpeningDialog.current) event.preventDefault()
            isOpeningDialog.current = false
          }}
        >
          <DropdownMenuItem onSelect={() => open('edit')}>수정</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => open('delete')} className="text-destructive">
            삭제
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === 'edit'} onOpenChange={(isOpen) => !isOpen && setDialog(null)}>
        <FormDialogContent
          title={`${name} 수정`}
          description={jobName}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            restoreFocus()
          }}
        >
          {renderForm(record, () => {
            setDialog(null)
            records.retry()
          })}
        </FormDialogContent>
      </Dialog>
      <DeleteDialog
        isOpen={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title={`이 ${name}${particle} 삭제할까요?`}
        description={deleteDescription}
        path={`${path}/${record.id}`}
        // Reloading the list removes this row together with the dialog.
        onDeleted={records.retry}
        restoreFocus={restoreFocus}
      />
    </li>
  )
}
