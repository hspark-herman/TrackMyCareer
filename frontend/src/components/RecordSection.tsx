import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'

import { Card } from '@/components/Card'
import { ErrorNotice } from '@/components/ErrorNotice'
import { FormDialogContent } from '@/components/FormDialogContent'
import { Icon, PLUS_ICON } from '@/components/Icon'
import { Loading } from '@/components/Loading'
import { RecordMenu } from '@/components/RecordMenu'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import type { ApiError } from '@/lib/api'

interface RecordTexts {
  /** What the row shows, next to its menu. */
  content: ReactNode
  menuLabel: string
  deleteDescription: ReactNode
}

type RecordForm<T> =
  /** A form in a dialog, for a new record or for the given one. */
  | { render: (record: T | null, onSaved: () => void) => ReactNode }
  /** A page of its own. */
  | { addPath: string; editPath: (record: T) => string }

interface RecordSectionProps<T extends { id: number }> {
  /** What a record is called, such as 면접. */
  name: string
  /** The object particle for the name: 을 or 를. */
  particle: '을' | '를'
  /** The API path of the collection. */
  path: string
  /** Shown under the title of the add and edit dialogs. */
  jobName: string
  records: { data?: T[]; error?: ApiError; retry: () => void }
  describe: (record: T, index: number) => RecordTexts
  /** Where to add and edit records. */
  form: RecordForm<T>
  /** Called after a record was deleted. */
  onDeleted?: (record: T) => void
}

/** A list of a job's interviews or notes, with ways to add, edit, and delete them. */
export function RecordSection<T extends { id: number }>(props: RecordSectionProps<T>) {
  const { name, jobName, records, form } = props
  const [isAdding, setIsAdding] = useState(false)
  const addButton = useRef<HTMLElement>(null)
  const addLabel = (
    <>
      <Icon path={PLUS_ICON} className="size-3.5" />
      {name} 추가
    </>
  )

  return (
    <Card
      title={name}
      count={records.data?.length}
      action={
        'addPath' in form ? (
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link ref={(link) => void (addButton.current = link)} to={form.addPath}>
              {addLabel}
            </Link>
          </Button>
        ) : (
          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button ref={(button) => void (addButton.current = button)} variant="outline" size="sm" className="gap-1.5">
                {addLabel}
              </Button>
            </DialogTrigger>
            <FormDialogContent title={`${name} 추가`} description={jobName}>
              {form.render(null, () => {
                setIsAdding(false)
                records.retry()
              })}
            </FormDialogContent>
          </Dialog>
        )
      }
    >
      {records.error && <ErrorNotice error={records.error} onRetry={records.retry} />}
      {!records.error && !records.data && (
        <Loading label={`${name}${props.particle} 불러오는 중입니다`} className="flex flex-col gap-3 border-t py-4">
          <Skeleton className="w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </Loading>
      )}
      {records.data?.length === 0 && (
        <p className="border-t py-[13px] text-muted-foreground">아직 등록한 {name}
          {props.particle === '을' ? '이' : '가'} 없습니다.
        </p>
      )}
      {records.data && records.data.length > 0 && (
        <ul>
          {records.data.map((record, index) => (
            <RecordRow key={record.id} {...props} record={record} index={index} addButton={addButton} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function RecordRow<T extends { id: number }>({
  name,
  particle,
  path,
  jobName,
  records,
  describe,
  form,
  onDeleted,
  record,
  index,
  addButton,
}: RecordSectionProps<T> & { record: T; index: number; addButton: RefObject<HTMLElement | null> }) {
  const [isEditing, setIsEditing] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const { content, menuLabel, deleteDescription } = describe(record, index)

  return (
    <li className="flex items-start gap-3.5 border-t py-3.5">
      {content}
      <RecordMenu
        label={menuLabel}
        edit={'editPath' in form ? form.editPath(record) : () => setIsEditing(true)}
        deletion={{
          title: `이 ${name}${particle} 삭제할까요?`,
          description: deleteDescription,
          path: `${path}/${record.id}`,
          // Reloading the list removes this row together with the dialog.
          onDeleted: () => {
            onDeleted?.(record)
            records.retry()
          },
        }}
        buttonRef={menuButton}
        fallbackFocus={addButton}
        className="-my-[5px]"
      />

      {'render' in form && (
        <Dialog open={isEditing} onOpenChange={setIsEditing}>
          <FormDialogContent
            title={`${name} 수정`}
            description={jobName}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              menuButton.current?.focus()
            }}
          >
            {form.render(record, () => {
              setIsEditing(false)
              records.retry()
            })}
          </FormDialogContent>
        </Dialog>
      )}
    </li>
  )
}
