import {
  Pagination as PaginationNav,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/components/ui/pagination'
import type { PageResponse } from '@/lib/api'

interface PaginationProps {
  /** The page as the API returned it, whose number starts at 0. */
  page: Omit<PageResponse<unknown>, 'content'>
  /** Tells the page buttons apart when a screen has several lists. */
  label?: string
  /** What counts the elements. */
  unit?: string
  /** Receives a page number that starts at 1. */
  onPageChange: (page: number) => void
}

export function Pagination({ page: { page, size, totalElements, totalPages }, label = '페이지', unit = '건', onPageChange }: PaginationProps) {
  const current = page + 1
  const first = page * size + 1
  const last = Math.min(current * size, totalElements)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span role="status" className="text-muted-foreground">
        {totalElements}
        {unit} 중 {first}–{last}
      </span>
      {totalPages > 1 && (
        <PaginationNav aria-label={label}>
          <PaginationContent>
            {current > 1 && (
              <PaginationItem>
                <PaginationButton aria-label="이전 페이지" onClick={() => onPageChange(current - 1)}>
                  <Chevron path="M15 5l-7 7 7 7" />
                </PaginationButton>
              </PaginationItem>
            )}
            {visiblePages(current, totalPages).map((number, index) => (
              <PaginationItem key={number ?? `gap-${index}`}>
                {number === null ? (
                  <PaginationEllipsis />
                ) : (
                  <PaginationButton
                    aria-label={`${number}페이지`}
                    isActive={number === current}
                    onClick={() => onPageChange(number)}
                  >
                    {number}
                  </PaginationButton>
                )}
              </PaginationItem>
            ))}
            {current < totalPages && (
              <PaginationItem>
                <PaginationButton aria-label="다음 페이지" onClick={() => onPageChange(current + 1)}>
                  <Chevron path="M9 5l7 7-7 7" />
                </PaginationButton>
              </PaginationItem>
            )}
          </PaginationContent>
        </PaginationNav>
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
