import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

import { DOWNLOAD_ICON, Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/lib/api'
import { downloadFile } from '@/lib/download'
import { useAction } from '@/lib/useAction'

import { SettingsRow } from './SettingsRow'
import { SettingsSection } from './SettingsSection'

interface CalendarSectionProps {
  /** How many interviews are upcoming, once it is known. */
  count?: number
  error?: ApiError
  /** Gets a message about what was done. */
  onDone: (message: string) => void
}

export function CalendarSection({ count, error, onDone }: CalendarSectionProps) {
  const { isRunning, message, run } = useAction()

  // The Interviews page links to this section.
  const section = useRef<HTMLDivElement>(null)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#calendar') section.current?.scrollIntoView({ block: 'center' })
  }, [hash])

  async function download() {
    const { rowCount } = await downloadFile('/api/interviews/calendar', 'track-my-career-interviews.ics')
    onDone(`면접 ${rowCount}건을 파일로 받았습니다`)
  }

  return (
    <div ref={section}>
      <SettingsSection title="캘린더" description="면접 일정을 캘린더에서 보기">
        <SettingsRow
          title="캘린더 파일"
          description={
            count === 0
              ? '예정된 면접이 없습니다.'
              : `예정된 면접${count === undefined ? '' : ` ${count}건`}을 .ics 파일로 받습니다. Apple 캘린더와 Outlook에서도 열 수 있습니다.`
          }
          error={message ?? error?.message}
        >
          <Button variant="outline" size="sm" disabled={isRunning || count === 0} onClick={() => run(download)}>
            <Icon path={DOWNLOAD_ICON} className="size-3.5" />
            파일 받기
          </Button>
        </SettingsRow>
      </SettingsSection>
    </div>
  )
}
