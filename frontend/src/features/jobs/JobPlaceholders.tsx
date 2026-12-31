import { Loading } from '@/components/Loading'
import { Skeleton } from '@/components/ui/skeleton'

const CARD = 'rounded-xl border bg-card shadow-xs'

export function JobDetailLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Skeleton className="size-15 rounded-xl" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="w-64" />
        </div>
      </div>
      <div className={`flex h-[82px] items-center justify-between gap-4 px-6 ${CARD}`}>
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center gap-3">
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="w-16" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
          <TextCard lines={['w-full', 'w-11/12', 'w-4/5', 'w-2/3']} />
          <TextCard lines={['w-full', 'w-3/4']} />
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <TextCard lines={['w-full', 'w-full', 'w-full', 'w-full', 'w-full']} />
        </div>
      </div>
    </Loading>
  )
}

export function JobFormLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 py-1">
        <Skeleton className="w-56" />
        <Skeleton className="h-6 w-28" />
      </div>
      {[2, 3, 5].map((fields) => (
        <div key={fields} className={`flex flex-wrap gap-x-8 gap-y-5 p-6 ${CARD}`}>
          <div className="flex-[1_1_160px]">
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="grid min-w-0 flex-[5_1_420px] grid-cols-2 gap-5">
            {Array.from({ length: fields }, (_, index) => (
              <div key={index} className="flex flex-col gap-3">
                <Skeleton className="w-20" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Loading>
  )
}

function TextCard({ lines }: { lines: string[] }) {
  return (
    <div className={`flex flex-col gap-4 px-6 py-6 ${CARD}`}>
      <Skeleton className="h-4 w-24" />
      {lines.map((width, index) => (
        <Skeleton key={index} className={width} />
      ))}
    </div>
  )
}
