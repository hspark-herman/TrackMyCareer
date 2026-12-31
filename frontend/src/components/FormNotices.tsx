import type { ApiError } from '@/lib/api'
import { formatPastTime, formatTimestampWithTime } from '@/lib/date'
import { useNow } from '@/lib/useNow'

import { Icon, WARNING_ICON } from './Icon'
import { Button } from './ui/button'

interface ErrorSummaryProps {
  /** The fields to correct, in the order of the form. */
  fields: { id: string; label: string }[]
}

/** Lists the fields to correct at the top of the form. Each one leads to its field. */
export function ErrorSummary({ fields }: ErrorSummaryProps) {
  if (fields.length === 0) return null
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#ffc9c9] bg-[#fef2f2] px-5 py-4">
      <Icon path={WARNING_ICON} className="mt-0.5 size-4.5 text-destructive" />
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="font-semibold">저장하지 못했습니다. {fields.length}개 항목을 확인하세요.</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {fields.map(({ id, label }) => (
            <li key={id}>
              <Button
                type="button"
                variant="link"
                size="link"
                className="text-destructive underline underline-offset-4"
                onClick={() => {
                  const control = document.getElementById(id)
                  control?.scrollIntoView({ block: 'center' })
                  control?.focus({ preventScroll: true })
                }}
              >
                {label}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Offers the input of an earlier visit, when saving had failed. */
export function UnsavedNotice(props: { keptAt: string; onContinue: () => void; onDiscard: () => void }) {
  return (
    <section
      aria-label="저장하지 못한 내용이 있습니다"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted px-6 py-3"
    >
      <p className="min-w-0 flex-[1_1_320px]">
        <strong className="font-semibold">저장하지 못한 내용이 있습니다.</strong> {formatTimestampWithTime(props.keptAt)}에 이
        브라우저에 보관했습니다.
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={props.onDiscard}>
          버리기
        </Button>
        <Button type="button" size="sm" onClick={props.onContinue}>
          이어서 작성
        </Button>
      </div>
    </section>
  )
}

/** Says why nothing was saved, and what happens to the input. */
export function SaveFailure({ title, error, keptIn }: { title: string; error: ApiError; keptIn: 'browser' | 'draft' | null }) {
  const kept = !keptIn
    ? '이 창을 닫으면 입력한 내용이 사라집니다.'
    : keptIn === 'draft'
      ? '입력한 내용은 임시 저장했습니다.'
      : error.isUnreachable
        ? '입력한 내용은 이 브라우저에 보관했으니, 서버를 켠 뒤 다시 저장하세요.'
        : '입력한 내용은 이 브라우저에 보관했습니다.'

  return (
    <div role="alert" className="flex gap-3">
      <Icon path={WARNING_ICON} className="mt-0.5 size-4.5 text-destructive" />
      <p className="min-w-0 wrap-anywhere">
        <strong className="font-semibold">{title}</strong>{' '}
        {error.isUnreachable ? '서버에 연결할 수 없습니다.' : error.message}{' '}
        {kept}
      </p>
    </div>
  )
}

/** 자동 저장됨 · 3분 전, or with the day and the time after an hour. */
export function KeptStatus({ label, at }: { label: string; at: string }) {
  const now = useNow()
  const minutes = Math.floor((now.getTime() - new Date(at).getTime()) / (60 * 1000))

  return (
    <>
      <Icon path="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4l3 2" className="size-3.5" />
      {label} · {minutes < 1 ? '방금 전' : minutes < 60 ? `${minutes}분 전` : formatPastTime(at, now)}
    </>
  )
}
