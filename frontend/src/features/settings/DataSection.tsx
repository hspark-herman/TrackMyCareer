import { useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react'

import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { formatTimestampWithTime } from '@/lib/date'
import { downloadFile } from '@/lib/download'
import { useAction } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'
import { cn } from '@/lib/utils'

import { downloadBackup, getLastBackupAt, readBackup, type BackupSummary, type ChosenBackup } from './backup'
import { RestoreDialog } from './RestoreDialog'

const DOWNLOAD_ICON = 'M12 4v11M7 11l5 5 5-5M5 20h14'
const UPLOAD_ICON = 'M12 16V5M7 9l5-5 5 5M5 20h14'

/** Creates a backup file, restores from one, and exports the jobs. `onDone` gets a message about what was done. */
export function DataSection({ onDone }: { onDone: (message: string) => void }) {
  const titleId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const fileButton = useRef<HTMLButtonElement>(null)
  const { data: summary, error, retry: reloadSummary } = useApiGet<BackupSummary>('/api/backup/summary')
  const [lastBackupAt, setLastBackupAt] = useState(getLastBackupAt)
  const [chosen, setChosen] = useState<{ id: number; backup: ChosenBackup | null }>({ id: 0, backup: null })
  const [isUnreadable, setIsUnreadable] = useState(false)
  const { isRunning, message, run } = useAction()
  const csv = useAction()

  async function createBackup() {
    setLastBackupAt(await downloadBackup())
    onDone('백업 파일을 만들었습니다')
  }

  async function exportJobs() {
    const { rowCount } = await downloadFile('/api/jobs/export/all', 'track-my-career-jobs.csv')
    onDone(`공고 ${rowCount}건을 CSV로 받았습니다`)
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    const backup = await readBackup(file)
    // Otherwise choosing the same file again would do nothing.
    input.value = ''
    setIsUnreadable(!backup)
    if (!backup) return
    reloadSummary()
    setChosen(({ id }) => ({ id: id + 1, backup }))
  }

  const closeDialog = () => setChosen((value) => ({ ...value, backup: null }))

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-wrap gap-x-8 gap-y-5 rounded-xl border bg-card p-6 shadow-xs"
    >
      <div className="flex flex-[1_1_160px] flex-col gap-1">
        <h2 id={titleId} className="text-base font-semibold">
          데이터
        </h2>
        <p className="text-[13px] text-pretty text-muted-foreground">
          {summary
            ? `공고 ${summary.jobs}건, 회사 ${summary.companies}곳, 면접 ${summary.interviews}건, 메모 ${summary.notes}건`
            : error?.message}
        </p>
      </div>
      <div className="flex min-w-0 flex-[5_1_420px] flex-col gap-5">
        <Row
          title="백업"
          description={`모든 데이터를 파일 하나로 받습니다. ${
            lastBackupAt ? `마지막 백업: ${formatTimestampWithTime(lastBackupAt)}` : '아직 백업하지 않았습니다.'
          }`}
          error={message}
        >
          <Button variant="outline" size="sm" disabled={isRunning} onClick={() => run(createBackup)}>
            <Icon path={DOWNLOAD_ICON} className="size-3.5" />
            백업 파일 만들기
          </Button>
        </Row>
        <Row
          title="복원"
          description="백업 파일을 불러옵니다. 지금 있는 데이터는 백업 내용으로 바뀝니다."
          error={isUnreadable ? '백업 파일이 아니거나 파일이 손상되었습니다. 다른 파일을 선택해 주세요.' : undefined}
          className="border-t pt-5"
        >
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="복원할 백업 파일"
            className="hidden"
            onChange={chooseFile}
          />
          <Button ref={fileButton} variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
            <Icon path={UPLOAD_ICON} className="size-3.5" />
            파일 선택
          </Button>
        </Row>
        <Row
          title="공고 목록 내보내기"
          description="엑셀에서 열 수 있는 CSV 파일로 받습니다."
          error={csv.message}
          className="border-t pt-5"
        >
          <Button variant="outline" size="sm" disabled={csv.isRunning} onClick={() => csv.run(exportJobs)}>
            <Icon path={DOWNLOAD_ICON} className="size-3.5" />
            CSV 받기
          </Button>
        </Row>
      </div>
      <RestoreDialog
        key={chosen.id}
        backup={chosen.backup}
        current={summary}
        onBackup={createBackup}
        onRestored={() => {
          closeDialog()
          reloadSummary()
          onDone('백업 내용으로 복원했습니다')
        }}
        onClose={closeDialog}
        restoreFocus={() => fileButton.current?.focus()}
      />
    </section>
  )
}

interface RowProps {
  title: string
  description: string
  error?: string
  className?: string
  children: ReactNode
}

function Row({ title, description, error, className, children }: RowProps) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5', className)}>
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <h3 className="font-medium">{title}</h3>
        <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
        {error && <Alert className="text-[13px]">{error}</Alert>}
      </div>
      {children}
    </div>
  )
}
