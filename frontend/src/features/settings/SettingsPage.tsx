import { useState } from 'react'

import { Icon } from '@/components/Icon'
import { formatSavedTime } from '@/lib/date'
import { useNow } from '@/lib/useNow'

import { DataSection } from './DataSection'
import { PreferenceSections } from './PreferenceSections'

const CHECK_ICON = 'M5 12.5l4.5 4.5L19 7.5'

/** The other sections of the mockup join it with their features. */
export function SettingsPage() {
  const now = useNow()
  /** The last thing that was done here: a message, or when a setting was saved. */
  const [done, setDone] = useState<{ message: string } | { savedAt: string }>()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">설정</h1>
          <p className="text-muted-foreground">자주 쓰는 값과 알림, 데이터를 관리합니다.</p>
        </div>
        <span role="status" className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          <Icon path={CHECK_ICON} strokeWidth="2.5" className="size-3.5" />
          {!done
            ? '바꾸면 바로 저장됩니다'
            : 'message' in done
              ? done.message
              : `저장했습니다 · ${formatSavedTime(done.savedAt, now)}`}
        </span>
      </div>
      <PreferenceSections onSaved={() => setDone({ savedAt: new Date().toISOString() })} />
      <DataSection onDone={(message) => setDone({ message })} />
    </div>
  )
}
