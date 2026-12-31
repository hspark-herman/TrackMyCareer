import { useEffect } from 'react'

import { ErrorNotice } from '@/components/ErrorNotice'
import { NoJobsYet } from '@/components/NoJobsYet'
import { Pagination } from '@/components/Pagination'
import type { PageResponse } from '@/lib/api'
import { useApiGet } from '@/lib/useApiGet'
import { cn } from '@/lib/utils'

import { JobTable } from './JobTable'
import { StatusTabs } from './StatusTabs'
import type { JobStatusCounts, JobSummary } from './types'
import { toJobsPath, toStatusCountsPath, useJobListParams } from './useJobListParams'

export function AllJobsPage() {
  const { params, update } = useJobListParams()
  const jobs = useApiGet<PageResponse<JobSummary>>(toJobsPath(params))
  const counts = useApiGet<JobStatusCounts>(toStatusCountsPath(params.search))

  // The page in the URL can be past the end, for example after jobs were deleted.
  const lastPage = jobs.isLoading ? undefined : jobs.data?.totalPages
  const isPastEnd = lastPage !== undefined && params.page > Math.max(lastPage, 1)
  useEffect(() => {
    if (isPastEnd) update({ page: Math.max(lastPage, 1) }, { replace: true })
  }, [isPastEnd, lastPage, update])

  // Archived jobs are not in the list, but they are jobs.
  const hasNoJobs =
    !params.search &&
    !counts.data?.archived &&
    ((!counts.isLoading && counts.data?.total === 0) ||
      (!params.status && !params.archived && !jobs.isLoading && jobs.data?.totalElements === 0))

  return (
    <div className="flex flex-col gap-7">
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">모든 공고</h1>
      </header>

      {hasNoJobs ? (
        <NoJobsYet
          description="지원한 공고와 나중에 지원할 공고를 모두 모아 두세요. 원본이 내려가도 공고 내용이 남습니다."
        />
      ) : (
        <>
          <StatusTabs status={params.status} archived={params.archived} counts={counts.data} onSelect={update} />

          {jobs.error && (
            <ErrorNotice
              message={jobs.error}
              onRetry={() => {
                jobs.retry()
                counts.retry()
              }}
            />
          )}

          {!jobs.error && !jobs.data && (
            <p role="status" className="text-muted-foreground">
              공고를 불러오는 중입니다.
            </p>
          )}

          {jobs.data && !isPastEnd && (
            <div aria-busy={jobs.isLoading} className={cn('flex flex-col gap-7', jobs.isLoading && 'opacity-60')}>
              {jobs.data.content.length === 0 ? (
                <p role="status" className="text-muted-foreground">
                  {params.search
                    ? '검색 조건에 맞는 공고가 없습니다.'
                    : params.archived
                      ? '보관한 공고가 없습니다.'
                      : '이 상태의 공고가 없습니다.'}
                </p>
              ) : (
                <>
                  <JobTable
                    jobs={jobs.data.content}
                    archived={params.archived}
                    sort={params.sort}
                    onSortChange={(sort) => update({ sort })}
                  />
                  <Pagination page={jobs.data} onPageChange={(page) => update({ page })} />
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
