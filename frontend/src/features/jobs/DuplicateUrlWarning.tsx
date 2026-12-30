import { Link } from 'react-router'

import { useApiGet } from '@/lib/useApiGet'
import { useDebounced } from '@/lib/useDebounced'

import type { DuplicateJob } from './types'

/** Warns that a URL is already saved. This never blocks saving. */
export function DuplicateUrlWarning({ url, ignoreJobId }: { url: string; ignoreJobId?: number }) {
  const current = url.trim()
  const checked = useDebounced(current)
  const canCheck = /^https?:\/\/\S+$/i.test(checked)
  const { data, isLoading } = useApiGet<DuplicateJob[]>(
    canCheck ? `/api/jobs/duplicates?${new URLSearchParams({ url: checked })}` : null,
  )
  const duplicate = checked === current && !isLoading ? data?.find((job) => job.id !== ignoreJobId) : undefined

  return (
    // Always rendered, so that screen readers announce the warning. The margin cancels the gap while it is empty.
    <div role="status" className="empty:-mt-2">
      {duplicate && (
        <p className="flex items-start gap-2 text-warning">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          >
            <path d="M12 4L2.5 20h19zM12 10v4M12 17v.5" />
          </svg>
          <span>
            이미 등록된 URL입니다. 그래도 저장할 수 있습니다.{' '}
            {/* A new tab keeps what has been typed into the form. */}
            <Link to={`/jobs/${duplicate.id}`} target="_blank" className="underline">
              기존 공고 보기
            </Link>
          </span>
        </p>
      )}
    </div>
  )
}
