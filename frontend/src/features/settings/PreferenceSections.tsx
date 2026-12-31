import type { ReactNode } from 'react'

import { ErrorNotice } from '@/components/ErrorNotice'
import { Field } from '@/components/Field'
import { Loading } from '@/components/Loading'
import { OptionSelect } from '@/components/OptionSelect'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { DURATIONS } from '@/features/interviews/labels'
import { timeZoneOptions } from '@/features/interviews/timeZones'
import { CURRENCY_LABELS } from '@/features/jobs/labels'
import type { SalaryCurrency } from '@/features/jobs/salary'
import { toOptions } from '@/lib/options'
import type { Settings, StartPage, WeekStart } from '@/lib/settings'
import { useSettings } from '@/lib/useSettings'
import { useTypedText } from '@/lib/useTypedText'

import { NotificationSection } from './NotificationSection'
import { SettingsSection } from './SettingsSection'

const START_PAGE_LABELS: Record<StartPage, string> = { DASHBOARD: '대시보드', JOBS: '모든 공고', INTERVIEWS: '면접' }
const WEEK_START_LABELS: Record<WeekStart, string> = { SUNDAY: '일요일', MONDAY: '월요일' }

const FIELD = 'flex-[1_1_240px]'

/** The sections for the pages, new entries, and reminders. Every change is saved at once, and `onSaved` is called after it. */
export function PreferenceSections({ onSaved }: { onSaved: () => void }) {
  const { settings, error, reload, save } = useSettings()

  async function change(values: Partial<Settings>) {
    if (await save(values)) onSaved()
  }

  // Saving a setting would overwrite the others, which are not known.
  if (error) return <ErrorNotice error={error} onRetry={reload} />

  return (
    <>
      <SettingsSection title="화면" description="처음 보이는 화면과 달력">
        <Fields>
          <Choice
            id="startPage"
            label="시작 화면"
            value={settings.startPage}
            options={toOptions(START_PAGE_LABELS)}
            onChange={(value) => change({ startPage: value as StartPage })}
          />
          <Choice
            id="weekStart"
            label="한 주의 시작"
            value={settings.weekStart}
            options={toOptions(WEEK_START_LABELS)}
            onChange={(value) => change({ weekStart: value as WeekStart })}
          />
          <Choice
            id="timeZone"
            label="시간대"
            hint="새 면접을 추가할 때 선택되어 있습니다."
            value={settings.timeZone}
            options={timeZoneOptions('', settings.timeZone)}
            onChange={(timeZone) => change({ timeZone })}
          />
        </Fields>
      </SettingsSection>
      <SettingsSection title="입력 기본값" description="새로 기록할 때 미리 채울 값">
        <Fields>
          <ResumeVersion
            applied={settings.resumeVersion ?? ''}
            onApply={(text) => change({ resumeVersion: text || null })}
          />
          <Choice
            id="salaryCurrency"
            label="연봉 통화"
            value={settings.salaryCurrency}
            options={toOptions(CURRENCY_LABELS)}
            onChange={(value) => change({ salaryCurrency: value as SalaryCurrency })}
          />
          <Choice
            id="interviewMinutes"
            label="면접 소요 시간"
            value={String(settings.interviewMinutes)}
            options={DURATIONS.map((minutes) => ({ value: minutes, label: `${minutes}분` }))}
            onChange={(minutes) => change({ interviewMinutes: Number(minutes) })}
          />
        </Fields>
        <p className="text-[13px] leading-5 text-muted-foreground">이미 저장한 공고와 면접은 바뀌지 않습니다.</p>
      </SettingsSection>
      <NotificationSection onChange={change} />
    </>
  )
}

/** Shows fields only when it is known what is set. */
function Fields({ children }: { children: ReactNode }) {
  const { isPending } = useSettings()
  if (isPending) {
    return (
      <Loading className="flex flex-wrap gap-5">
        {[1, 2, 3].map((field) => (
          <Skeleton key={field} className={`h-9 ${FIELD}`} />
        ))}
      </Loading>
    )
  }
  return <div className="flex flex-wrap gap-5">{children}</div>
}

interface ChoiceProps {
  id: string
  label: string
  hint?: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

function Choice({ id, label, hint, value, options, onChange }: ChoiceProps) {
  return (
    <Field id={id} label={label} hint={hint} className={FIELD}>
      <OptionSelect
        id={id}
        aria-describedby={hint && `${id}-hint`}
        value={value}
        onValueChange={onChange}
        options={options}
        placeholder="선택"
      />
    </Field>
  )
}

function ResumeVersion({ applied, onApply }: { applied: string; onApply: (text: string) => void }) {
  const { value, setValue, apply } = useTypedText({ applied, onApply, isLive: true })
  return (
    <Field id="resumeVersion" label="이력서 버전" className={FIELD}>
      <Input
        id="resumeVersion"
        value={value}
        maxLength={255}
        placeholder="예: backend_v3"
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => value.trim() !== applied && apply()}
      />
    </Field>
  )
}
