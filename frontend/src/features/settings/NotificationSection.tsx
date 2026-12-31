import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { getPermission } from '@/features/reminders/permission'
import { ReminderChoices } from '@/features/reminders/ReminderChoices'
import type { Settings } from '@/lib/settings'
import { useSettings } from '@/lib/useSettings'

import { SettingsRow } from './SettingsRow'
import { SettingsSection } from './SettingsSection'

const PERMISSION_TEXTS: Record<ReturnType<typeof getPermission>, string> = {
  granted: '이 브라우저에서 알림을 보여 줍니다.',
  default: '브라우저에서 허용해야 아래 알림을 받을 수 있습니다.',
  denied: '브라우저에서 알림을 차단했습니다. 주소창 옆의 사이트 설정에서 알림을 허용한 뒤 새로고침해 주세요.',
  unsupported: '이 브라우저는 알림을 지원하지 않습니다.',
}

export function NotificationSection({ onChange }: { onChange: (values: Partial<Settings>) => void }) {
  const { settings, isPending } = useSettings()
  const [permission, setPermission] = useState(getPermission)

  async function askPermission() {
    await Notification.requestPermission()
    setPermission(getPermission())
  }

  return (
    <SettingsSection title="알림" description="앱이 열려 있을 때만 알립니다">
      <SettingsRow title="브라우저 알림" description={PERMISSION_TEXTS[permission]}>
        {permission === 'default' && (
          <Button variant="outline" size="sm" onClick={askPermission}>
            알림 허용
          </Button>
        )}
        {permission === 'granted' && (
          <Badge className="rounded-full bg-[#d0fae5] px-[9px] leading-[22px] text-[#006045]">허용됨</Badge>
        )}
      </SettingsRow>
      {!isPending && (
        <>
          <SettingsRow
            title="면접 미리 알림"
            description="새 면접에 기본으로 선택됩니다. 면접마다 바꿀 수 있습니다."
            className="border-t pt-5"
          >
            <div role="group" aria-label="면접 미리 알림">
              <ReminderChoices value={settings.reminders} onChange={(reminders) => onChange({ reminders })} />
            </div>
          </SettingsRow>
          <SettingsRow
            title="공고 마감 알림"
            description="저장만 하고 아직 지원하지 않은 공고를 마감 하루 전에 알립니다."
            className="border-t pt-5"
          >
            <Switch
              aria-label="공고 마감 알림"
              checked={settings.remindDeadline}
              onCheckedChange={(remindDeadline) => onChange({ remindDeadline })}
            />
          </SettingsRow>
        </>
      )}
    </SettingsSection>
  )
}
