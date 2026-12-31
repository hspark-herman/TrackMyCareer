import { useState } from 'react'
import { useNavigate } from 'react-router'

import { Icon, PLUS_ICON } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/** Opens the form for a new job, with the pasted URL filled in. */
export function AddOpportunity() {
  const [url, setUrl] = useState('')
  const navigate = useNavigate()

  return (
    <section
      aria-label="새로운 기회 추가하기"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border bg-card px-6 py-4 shadow-xs"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <Icon path={PLUS_ICON} className="size-[18px]" />
        </span>
        <h2 className="text-base font-semibold">새로운 기회 추가하기</h2>
      </div>
      <form
        noValidate
        className="flex min-w-0 flex-[0_1_520px] gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const text = url.trim()
          void navigate(text ? `/jobs/new?${new URLSearchParams({ url: text })}` : '/jobs/new')
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Icon
            path="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"
            className="absolute top-2.5 left-3 text-muted-foreground"
          />
          <Input
            type="url"
            aria-label="공고 URL"
            placeholder="URL 붙여넣기"
            className="pl-9"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </div>
        <Button type="submit">
          <Icon path={PLUS_ICON} />
          신규 공고
        </Button>
      </form>
    </section>
  )
}
