import { useState, type ReactNode } from 'react'

import { Pagination } from '@/components/Pagination'

const PAGE_SIZE = 5

interface ListCardProps<T> {
  title: string
  description: string
  actions?: ReactNode
  items: T[]
  /** How the items are sorted. Another order starts again at the first page. */
  order?: string
  emptyMessage: string
  /** Renders a list item, which needs a key. */
  renderItem: (item: T) => ReactNode
}

/** A titled list that shows 5 items at a time. The items are all loaded, so changing the page needs no request. */
export function ListCard<T>({ title, description, actions, items, order, emptyMessage, renderItem }: ListCardProps<T>) {
  const [selected, setSelected] = useState({ order, page: 1 })
  const selectedPage = selected.order === order ? selected.page : 1
  const totalPages = Math.ceil(items.length / PAGE_SIZE)
  // The list can get shorter while its last page is open.
  const page = Math.min(selectedPage, Math.max(totalPages, 1)) - 1

  return (
    <section aria-label={title} className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex min-h-[88px] flex-wrap items-center justify-between gap-3 px-6 py-5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {items.length === 0 ? (
        <p className="border-t px-6 py-4 text-muted-foreground">{emptyMessage}</p>
      ) : (
        <>
          <ul>{items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(renderItem)}</ul>
          <div className="flex min-h-15 flex-col justify-center border-t px-6 py-3">
            <Pagination
              label={`${title} 페이지`}
              page={{ page, size: PAGE_SIZE, totalElements: items.length, totalPages }}
              onPageChange={(next) => setSelected({ order, page: next })}
            />
          </div>
        </>
      )}
    </section>
  )
}

interface ListRowProps {
  avatar: ReactNode
  title: ReactNode
  details: ReactNode
  /** The two lines on the right. */
  when: ReactNode
  date: string
}

export function ListRow({ avatar, title, details, when, date }: ListRowProps) {
  return (
    <li className="flex items-center gap-4 border-t px-6 py-3.5 leading-5 hover:bg-[#fafafa]">
      {avatar}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">{details}</div>
      </div>
      <div className="flex shrink-0 flex-col gap-1 text-right tabular-nums">
        <span className="font-medium">{when}</span>
        <span className="text-[13px] text-muted-foreground">{date}</span>
      </div>
    </li>
  )
}
