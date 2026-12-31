import { Loading } from '@/components/Loading'
import { Skeleton } from '@/components/ui/skeleton'

import { SummaryCards } from './SummaryCards'

export function DashboardLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <SummaryCards />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(520px,100%),1fr))] items-start gap-4">
        <ListPlaceholder title="마감 임박 공고" />
        <ListPlaceholder title="예정된 면접" />
      </div>
    </Loading>
  )
}

function ListPlaceholder({ title }: { title: string }) {
  return (
    <section aria-label={title} className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex min-h-[88px] flex-col justify-center gap-2 px-6 py-5">
        <h2 className="text-base font-semibold">{title}</h2>
        <Skeleton className="h-3 w-52" />
      </div>
      {[1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="flex items-center gap-4 border-t px-6 py-3.5">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-3 py-1">
            <Skeleton className="w-[46%]" />
            <Skeleton className="h-3 w-30" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-3">
            <Skeleton className="w-9" />
            <Skeleton className="h-3 w-22" />
          </div>
        </div>
      ))}
    </section>
  )
}
