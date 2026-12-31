import type { ReactNode } from 'react'

import { ARCHIVE_ICON, SEARCH_ICON } from '@/components/Icon'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import { withAnd } from '@/lib/korean'

import { STATUS_LABELS } from './labels'
import type { JobListParams } from './useJobListParams'

interface NoMatchingJobsProps {
  params: JobListParams
  onChange: (changes: Partial<JobListParams>) => void
}

/** Shown when jobs exist, but none match the search and the filter. */
export function NoMatchingJobs({ params: { search, status, archived }, onChange }: NoMatchingJobsProps) {
  const filter = archived ? '보관됨' : status && STATUS_LABELS[status]
  const clearFilter = () => onChange({ status: null, archived: false })

  if (!search && !filter) {
    return (
      <StatePanel
        level={2}
        icon={ARCHIVE_ICON}
        title="공고를 모두 보관했습니다"
        description="보관한 공고는 보관됨 목록에서 볼 수 있습니다."
        actions={
          <Button variant="outline" onClick={() => onChange({ archived: true })}>
            보관됨 보기
          </Button>
        }
      />
    )
  }

  if (!search) {
    return (
      <StatePanel
        level={2}
        icon={SEARCH_ICON}
        title={`${filter} 상태인 공고가 없습니다`}
        description="다른 상태를 고르거나 조건을 풀어 보세요."
        actions={
          <Button variant="outline" onClick={clearFilter}>
            조건 초기화
          </Button>
        }
      />
    )
  }

  return (
    <StatePanel
      level={2}
      icon={SEARCH_ICON}
      title={`${withAnd(`'${search}'`)} 맞는 공고가 없습니다`}
      description={`공고 제목, 회사, 메모에서 찾았습니다. ${filter ? '검색어를 줄이거나 조건을 풀어 보세요.' : '검색어를 줄여 보세요.'}`}
      details={
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          <Chip>검색어: {search}</Chip>
          {filter && <Chip>상태: {filter}</Chip>}
        </div>
      }
      actions={
        <>
          <Button onClick={() => onChange({ search: '' })}>검색어 지우기</Button>
          {filter && (
            <Button variant="outline" onClick={clearFilter}>
              조건 초기화
            </Button>
          )}
        </>
      }
    />
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-xl bg-muted px-2.5 text-[13px] leading-6 wrap-anywhere text-[#404040]">{children}</span>
  )
}
