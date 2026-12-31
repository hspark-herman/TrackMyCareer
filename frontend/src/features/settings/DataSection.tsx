import { useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'

import { DOWNLOAD_ICON, Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { formatTimestampWithTime } from '@/lib/date'
import { downloadFile } from '@/lib/download'
import { useAction } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'
import { useSettings } from '@/lib/useSettings'

import { downloadBackup, getLastBackupAt, readBackup, type BackupSummary, type ChosenBackup } from './backup'
import { DeleteAllDialog } from './DeleteAllDialog'
import { RestoreDialog } from './RestoreDialog'
import { SettingsRow } from './SettingsRow'
import { SettingsSection } from './SettingsSection'

const UPLOAD_ICON = 'M12 16V5M7 9l5-5 5 5M5 20h14'

interface DataSectionProps {
  /** Gets a message about what was done. */
  onDone: (message: string) => void
  /** Called when a backup has replaced the data. */
  onRestored: () => void
}

/** Creates a backup file, restores from one, exports the jobs, and deletes everything. */
export function DataSection({ onDone, onRestored }: DataSectionProps) {
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const fileButton = useRef<HTMLButtonElement>(null)
  const { data: summary, error, retry: reloadSummary } = useApiGet<BackupSummary>('/api/backup/summary')
  const [lastBackupAt, setLastBackupAt] = useState(getLastBackupAt)
  const [chosen, setChosen] = useState<{ id: number; backup: ChosenBackup | null }>({ id: 0, backup: null })
  const deleteButton = useRef<HTMLButtonElement>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const { isRunning, message, run } = useAction()
  const csv = useAction()
  const { reload: reloadSettings } = useSettings()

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

  const counts =
    summary && `공고 ${summary.jobs}건, 회사 ${summary.companies}곳, 면접 ${summary.interviews}건, 메모 ${summary.notes}건`

  return (
    <SettingsSection
      title="데이터"
      description={counts ?? error?.message}
    >
      <SettingsRow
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
      </SettingsRow>
      <SettingsRow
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
      </SettingsRow>
      <SettingsRow
        title="공고 목록 내보내기"
        description="엑셀에서 열 수 있는 CSV 파일로 받습니다."
        error={csv.message}
        className="border-t pt-5"
      >
        <Button variant="outline" size="sm" disabled={csv.isRunning} onClick={() => csv.run(exportJobs)}>
          <Icon path={DOWNLOAD_ICON} className="size-3.5" />
          CSV 받기
        </Button>
      </SettingsRow>
      <SettingsRow
        title="모든 데이터 삭제"
        description="공고, 회사, 면접, 메모를 모두 지웁니다. 되돌릴 수 없습니다."
        isDestructive
        className="border-t pt-5"
      >
        <Button
          ref={deleteButton}
          variant="outline"
          size="sm"
          className="text-destructive"
          onClick={() => {
            reloadSummary()
            setIsDeleting(true)
          }}
        >
          모두 삭제
        </Button>
      </SettingsRow>
      <DeleteAllDialog
        isOpen={isDeleting}
        counts={counts}
        onBackup={createBackup}
        onDeleted={() => navigate('/')}
        onClose={() => setIsDeleting(false)}
        restoreFocus={() => deleteButton.current?.focus()}
      />
      <RestoreDialog
        key={chosen.id}
        backup={chosen.backup}
        current={summary}
        onBackup={createBackup}
        onRestored={() => {
          closeDialog()
          reloadSummary()
          reloadSettings()
          onRestored()
          onDone('백업 내용으로 복원했습니다')
        }}
        onClose={closeDialog}
        restoreFocus={() => fileButton.current?.focus()}
      />
    </SettingsSection>
  )
}
