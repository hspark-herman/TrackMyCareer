import { useState } from 'react'

import { Icon } from '@/components/Icon'

import { DataSection } from './DataSection'

const CHECK_ICON = 'M5 12.5l4.5 4.5L19 7.5'

/** Only the data section so far. The other sections of the mockup join it with their features. */
export function SettingsPage() {
  const [done, setDone] = useState<string>()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">설정</h1>
          <p className="text-muted-foreground">데이터를 백업하고 복원하거나 CSV로 받습니다.</p>
        </div>
        <span role="status" className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          {done && (
            <>
              <Icon path={CHECK_ICON} strokeWidth="2.5" className="size-3.5" />
              {done}
            </>
          )}
        </span>
      </div>
      <DataSection onDone={setDone} />
    </div>
  )
}
