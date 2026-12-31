import { useEffect, useRef, useState } from 'react'

import { DoneToast } from '@/components/DoneToast'
import { ExportButton } from '@/components/ExportButton'
import { FailureToast } from '@/components/FailureToast'
import { LoadError } from '@/components/LoadError'
import { NoJobsYet } from '@/components/NoJobsYet'
import { Pagination } from '@/components/Pagination'
import { UndoToast } from '@/components/UndoToast'
import { apiDelete, apiPut, type PageResponse } from '@/lib/api'
import { useAction } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'
import { useCsvExport } from '@/lib/useCsvExport'
import { cn } from '@/lib/utils'

import { JobColumnMenu } from './JobColumnMenu'
import { JobDraftList } from './JobDraftList'
import { JobFilterForm } from './JobFilterForm'
import { JobSortSelect } from './JobSortSelect'
import { JobTable, JobTableLoading } from './JobTable'
import { NoMatchingJobs } from './NoMatchingJobs'
import { StatusTabs } from './StatusTabs'
import type { JobStatusCounts, JobSummary } from './types'
import { useJobColumns } from './useJobColumns'
import { useJobDrafts } from './useJobDrafts'
import { describeFilters, hasFilters, useJobFilterOptions } from './useJobFilterOptions'
import { toExportPath, toJobsPath, toStatusCountsPath, useJobListParams, viewOf } from './useJobListParams'

export function AllJobsPage() {
  const { params, update } = useJobListParams()
  const jobs = useApiGet<PageResponse<JobSummary>>(params.drafts ? null : toJobsPath(params))
  const counts = useApiGet<JobStatusCounts>(toStatusCountsPath(params))
  const drafts = useJobDrafts(params.search)
  const filterOptions = useJobFilterOptions(params)
  const columns = useJobColumns()

  const heading = useRef<HTMLHeadingElement>(null)
  const { isRunning, failure, dismissFailure, run } = useAction()
  const csv = useCsvExport(run, (count) => `공고 ${count}건을 CSV로 받았습니다.`)
  /** The jobs restored on this page, as they were before, for undoing them one by one. */
  const [restored, setRestored] = useState<JobSummary[]>([])
  const lastRestored = restored[restored.length - 1]

  function reload() {
    jobs.retry()
    counts.retry()
  }

  const unarchive = (job: JobSummary) =>
    run(
      async () => {
        await apiDelete(`/api/jobs/${job.id}/archive`)
        csv.clearMessage()
        setRestored((current) => [...current, job])
        reload()
        // The button that was pressed disappears with its row.
        heading.current?.focus({ preventScroll: true })
      },
      {
        title: '보관을 해제하지 못했습니다',
        description: `${job.companyName} ${job.jobTitle} 공고는 아직 보관되어 있습니다.`,
      },
    )

  const undo = () =>
    run(
      async () => {
        // With its earlier time, the job goes back to the same place in the list.
        await apiPut(`/api/jobs/${lastRestored.id}/archive`, { archivedAt: lastRestored.archivedAt })
        setRestored((current) => current.slice(0, -1))
        reload()
      },
      {
        title: '되돌리지 못했습니다',
        description: `${lastRestored.companyName} ${lastRestored.jobTitle} 공고는 보관이 해제되어 있습니다.`,
      },
    )

  // The page in the URL can be past the end, for example after jobs were deleted.
  const lastPage = jobs.isLoading ? undefined : jobs.data?.totalPages
  const isPastEnd = lastPage !== undefined && params.page > Math.max(lastPage, 1)
  useEffect(() => {
    if (isPastEnd) update({ page: Math.max(lastPage, 1) }, { replace: true })
  }, [isPastEnd, lastPage, update])

  if (jobs.error) return <LoadError error={jobs.error} onRetry={reload} />

  if (params.drafts && drafts.error) return <LoadError error={drafts.error} onRetry={drafts.reload} />

  // An empty list says nothing about the filter that is still loading.
  const page = jobs.isLoading && jobs.data?.content.length === 0 ? undefined : jobs.data

  // Archived jobs are not in the list, but they are jobs.
  const hasNoJobs =
    !params.search &&
    !hasFilters(params) &&
    !params.drafts &&
    !counts.data?.archived &&
    ((!counts.isLoading && counts.data?.total === 0) ||
      (!params.status && !params.archived && !jobs.isLoading && jobs.data?.totalElements === 0))

  // The button that was pressed disappears.
  const focusHeading = () => heading.current?.focus({ preventScroll: true })
  // The tabs lead to the drafts even before the first job is saved.
  const hasTabs = !hasNoJobs || drafts.hasAny
  const canSort = params.drafts ? Boolean(drafts.data?.length) : !hasNoJobs

  return (
    <div className="flex flex-col gap-4">
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h1 ref={heading} tabIndex={-1} className="text-2xl leading-9 font-semibold tracking-[-0.02em] outline-none">
          모든 공고
        </h1>
        {canSort && (
          <div className="flex flex-wrap gap-2">
            <JobSortSelect view={viewOf(params)} sort={params.sort} onSortChange={(sort) => update({ sort })} />
            {!params.drafts && (
              <>
                <JobColumnMenu archived={params.archived} hidden={columns.hidden} onToggle={columns.toggle} />
                <ExportButton
                  disabled={isRunning || !page?.totalElements}
                  onClick={() => csv.start(toExportPath(params))}
                />
              </>
            )}
          </div>
        )}
      </header>

      {hasTabs && (
        <StatusTabs
          status={params.status}
          archived={params.archived}
          drafts={params.drafts}
          counts={counts.data}
          draftCount={drafts.data?.length}
          onSelect={update}
        />
      )}

      {!params.drafts && !hasNoJobs && <JobFilterForm filters={params} options={filterOptions} onChange={update} />}

      {params.drafts ? (
        <JobDraftList
          drafts={drafts.data}
          params={params}
          onChange={update}
          onReload={drafts.reload}
          onButtonGone={focusHeading}
        />
      ) : hasNoJobs ? (
        <NoJobsYet
          description="지원한 공고와 나중에 지원할 공고를 모두 모아 두세요. 원본이 내려가도 공고 내용이 남습니다."
        />
      ) : (
        <>
          {!page && <JobTableLoading archived={params.archived} sort={params.sort} hidden={columns.hidden} />}

          {page && !isPastEnd && (
            <div aria-busy={jobs.isLoading} className={cn('flex flex-col gap-4', jobs.isLoading && 'opacity-60')}>
              {page.content.length === 0 ? (
                params.archived && !params.search && !hasFilters(params) ? (
                  <EmptyArchive />
                ) : (
                  <NoMatchingJobs
                    params={params}
                    filters={describeFilters(params, filterOptions)}
                    onChange={(changes) => {
                      update(changes)
                      focusHeading()
                    }}
                  />
                )
              ) : (
                <>
                  <JobTable
                    jobs={page.content}
                    archived={params.archived}
                    sort={params.sort}
                    hidden={columns.hidden}
                    onUnarchive={unarchive}
                  />
                  <Pagination page={page} onPageChange={(page) => update({ page })} />
                </>
              )}
            </div>
          )}
        </>
      )}

      <UndoToast
        message={
          params.archived && lastRestored && !failure && !csv.message
            ? `${lastRestored.companyName} ${lastRestored.jobTitle} 공고의 보관을 해제했습니다.`
            : undefined
        }
        onUndo={undo}
      />
      <DoneToast message={failure ? undefined : csv.message} onClose={csv.clearMessage} />
      <FailureToast failure={failure} onClose={dismissFailure} />
    </div>
  )
}

function EmptyArchive() {
  return (
    <section className="flex flex-col gap-1 rounded-xl border px-6 py-14 text-center">
      <h2 className="text-base font-semibold">보관한 공고가 없습니다</h2>
      <p className="text-muted-foreground">공고 상세의 개요 탭에서 공고를 보관할 수 있습니다.</p>
    </section>
  )
}
