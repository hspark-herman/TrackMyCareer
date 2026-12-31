import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { FailureToast } from '@/components/FailureToast'
import { SEARCH_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { Loading } from '@/components/Loading'
import { Pagination } from '@/components/Pagination'
import { StatePanel } from '@/components/StatePanel'
import { UndoToast } from '@/components/UndoToast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { formatPastTime } from '@/lib/date'
import { withAnd } from '@/lib/korean'
import { useDraftDeletion } from '@/lib/useDraftDeletion'
import { useNow } from '@/lib/useNow'
import { cn } from '@/lib/utils'

import { Head } from './JobTable'
import type { JobDraft } from './useJobDrafts'
import type { JobListParams } from './useJobListParams'

const PAGE_SIZE = 10
const CELL = 'px-3 py-3.5'

interface JobDraftListProps {
  /** Last saved first. Left out while loading. */
  drafts?: JobDraft[]
  params: JobListParams
  onChange: (changes: Partial<JobListParams>) => void
  onReload: () => void
  /** Called when the button that was pressed disappears. */
  onButtonGone: () => void
}

/** The drafts of jobs, with buttons to go on with one and to delete it. */
export function JobDraftList({ drafts, params, onChange, onReload, onButtonGone }: JobDraftListProps) {
  const { remove, undo, lastDeleted, failure, dismissFailure } = useDraftDeletion<JobDraft>({
    failures: {
      remove: (item) => ({
        title: '임시 저장을 삭제하지 못했습니다',
        description: `${titleOf(item)} 공고는 아직 임시 저장되어 있습니다.`,
      }),
      undo: (item) => ({
        title: '되돌리지 못했습니다',
        description: `${titleOf(item)} 공고의 임시 저장은 삭제되어 있습니다.`,
      }),
    },
    onReload,
    onButtonGone,
  })

  const sorted = params.sort === 'savedAt,asc' ? drafts && [...drafts].reverse() : drafts
  const totalPages = Math.ceil((drafts?.length ?? 0) / PAGE_SIZE)
  // The page in the URL can be past the end, for example after a draft was deleted.
  const page = Math.min(params.page, Math.max(totalPages, 1)) - 1

  return (
    <>
      {!sorted && <DraftsLoading />}
      {sorted?.length === 0 &&
        (params.search ? (
          <StatePanel
            level={2}
            icon={SEARCH_ICON}
            title={`${withAnd(`'${params.search}'`)} 맞는 임시 저장이 없습니다`}
            description="공고 제목과 회사에서 찾았습니다. 검색어를 줄여 보세요."
            actions={
              <Button
                onClick={() => {
                  onChange({ search: '' })
                  onButtonGone()
                }}
              >
                검색어 지우기
              </Button>
            }
          />
        ) : (
          <section className="flex flex-col gap-1 rounded-xl border px-6 py-14 text-center">
            <h2 className="text-base font-semibold">임시 저장한 공고가 없습니다</h2>
            <p className="text-muted-foreground">신규 공고를 작성하다가 임시 저장하면 여기에서 이어서 쓸 수 있습니다.</p>
          </section>
        ))}
      {sorted && sorted.length > 0 && (
        <>
          <DraftsFrame>
            {sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item) => (
              <DraftRow key={item.draft.id} item={item} onDelete={() => remove(item)} />
            ))}
          </DraftsFrame>
          <Pagination
            page={{ page, size: PAGE_SIZE, totalElements: sorted.length, totalPages }}
            onPageChange={(page) => onChange({ page })}
          />
        </>
      )}

      <UndoToast
        message={lastDeleted ? `임시 저장한 공고를 삭제했습니다: ${titleOf(lastDeleted)}` : undefined}
        onUndo={undo}
      />
      <FailureToast failure={failure} onClose={dismissFailure} />
    </>
  )
}

function DraftRow({ item, onDelete }: { item: JobDraft; onDelete: () => void }) {
  const now = useNow()
  const { draft, title, companyName } = item
  const name = titleOf(item)
  const path = `/jobs/new?draft=${draft.id}`

  return (
    <TableRow className="hover:bg-[#fafafa]">
      <TableRowHead className={cn(CELL, 'pl-6')}>
        <div className="flex items-center gap-3">
          <JobAvatar id={draft.id} title={title} />
          <Link to={path} className={cn('min-w-0 wrap-anywhere hover:underline', !title && 'text-muted-foreground')}>
            {name}
          </Link>
        </div>
      </TableRowHead>
      <TableCell className={cn(CELL, 'wrap-anywhere')}>{companyName || '–'}</TableCell>
      <TableCell className={cn(CELL, title && companyName ? 'text-[#006045]' : 'text-warning')}>
        {describeMissing(item)}
      </TableCell>
      <TableCell className={cn(CELL, 'whitespace-nowrap text-muted-foreground')}>
        {formatPastTime(draft.savedAt, now)}
      </TableCell>
      <TableCell className={cn(CELL, 'pr-6')}>
        <div className="flex justify-end gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={path} aria-label={`${name} 이어서 작성`}>
              이어서 작성
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive"
            aria-label={`${name} 임시 저장 삭제`}
            onClick={onDelete}
          >
            삭제
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

function DraftsFrame({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="임시 저장한 공고 목록"
      className="min-w-0 overflow-hidden rounded-lg border shadow-xs"
    >
      <Table className="min-w-[860px]">
        <TableHeader className="bg-[#fafafa]">
          <TableRow>
            <Head className="w-[30%] pl-6">공고</Head>
            <Head className="w-[15%]">회사</Head>
            <Head className="w-[22%]">남은 항목</Head>
            <Head className="w-[14%]">마지막 저장</Head>
            <Head className="relative w-[19%] pr-6">
              <span className="sr-only">작업</span>
            </Head>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </section>
  )
}

function DraftsLoading() {
  return (
    <Loading>
      <DraftsFrame>
        {[1, 2, 3].map((row) => (
          <TableRow key={row}>
            <TableCell className={cn(CELL, 'pl-6')}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-lg" />
                <Skeleton className="w-30" />
              </div>
            </TableCell>
            {['w-16', 'w-40', 'w-18', 'ml-auto w-29'].map((width) => (
              <TableCell key={width} className={cn(CELL, 'last:pr-6')}>
                <Skeleton className={width} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </DraftsFrame>
    </Loading>
  )
}

const titleOf = ({ title }: JobDraft) => title || '제목 없음'

function describeMissing({ title, companyName }: JobDraft): string {
  if (title && companyName) return '필수 항목을 모두 입력했습니다'
  if (title) return '회사를 선택하지 않았습니다'
  return companyName ? '공고 제목이 비어 있습니다' : '공고 제목과 회사가 비어 있습니다'
}
