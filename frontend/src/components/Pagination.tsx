import type { ReactNode } from 'react'

import type { PageResponse } from '@/lib/api'
import { cn } from '@/lib/utils'

interface PaginationProps {
  /** The page as the API returned it, whose number starts at 0. */
  page: Omit<PageResponse<unknown>, 'content'>
  /** Receives a page number that starts at 1. */
  onPageChange: (page: number) => void
}

export function Pagination({ page: { page, size, totalElements, totalPages }, onPageChange }: PaginationProps) {
  const current = page + 1
  const first = page * size + 1
  const last = Math.min(current * size, totalElements)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span role="status" className="text-muted-foreground">
        {totalElements}건 중 {first}–{last}
      </span>
      {totalPages > 1 && (
        <nav aria-label="페이지" className="flex gap-1">
          {current > 1 && (
            <PageButton label="이전 페이지" onClick={() => onPageChange(current - 1)}>
              <Chevron path="M15 5l-7 7 7 7" />
            </PageButton>
          )}
          {visiblePages(current, totalPages).map((number, index) =>
            number === null ? (
              <span key={`gap-${index}`} aria-hidden="true" className="flex w-6 items-center justify-center">
                …
              </span>
            ) : (
              <PageButton
                key={number}
                label={`${number}페이지`}
                isCurrent={number === current}
                onClick={() => onPageChange(number)}
              >
                {number}
              </PageButton>
            ),
          )}
          {current < totalPages && (
            <PageButton label="다음 페이지" onClick={() => onPageChange(current + 1)}>
              <Chevron path="M9 5l7 7-7 7" />
            </PageButton>
          )}
        </nav>
      )}
    </div>
  )
}

/** Up to 7 pages are all shown. Beyond that: the first, the last, and those around the current one. Null is a gap. */
function visiblePages(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const start = Math.min(Math.max(current - 1, 2), total - 3)
  const end = Math.max(Math.min(current + 1, total - 1), 4)
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  return [1, ...(start > 2 ? [null] : []), ...middle, ...(end < total - 1 ? [null] : []), total]
}

function PageButton({
  label,
  isCurrent = false,
  onClick,
  children,
}: {
  label: string
  isCurrent?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isCurrent ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
      )}
    >
      {children}
    </button>
  )
}

function Chevron({ path }: { path: string }) {
  return (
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
    >
      <path d={path} />
    </svg>
  )
}
