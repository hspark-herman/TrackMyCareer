import { ARCHIVE_ICON, SEARCH_ICON } from '@/components/Icon'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import { withAnd } from '@/lib/korean'

import { STATUS_LABELS } from './labels'
import { NO_FILTERS } from './useJobFilterOptions'
import type { JobListParams } from './useJobListParams'

interface NoMatchingJobsProps {
  params: JobListParams
  /** What the filters below the tabs ask for, one text for each. */
  filters: string[]
  onChange: (changes: Partial<JobListParams>) => void
}

/** Shown when jobs exist, but none match the search, the status, and the filters. */
export function NoMatchingJobs({ params: { search, status, archived }, filters, onChange }: NoMatchingJobsProps) {
  const state = archived ? '보관됨' : status && STATUS_LABELS[status]
  const clearFilter = () => onChange({ status: null, archived: false, ...NO_FILTERS })
  const conditions = [...(state ? [`상태: ${state}`] : []), ...filters]

  if (!search && conditions.length === 0) {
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
        title={filters.length > 0 ? '조건에 맞는 공고가 없습니다' : `${state} 상태인 공고가 없습니다`}
        description={filters.length > 0 ? '조건을 바꾸거나 풀어 보세요.' : '다른 상태를 고르거나 조건을 풀어 보세요.'}
        details={filters.length > 0 && <Chips texts={conditions} />}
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
      description={`공고 제목, 회사, 메모에서 찾았습니다. ${conditions.length > 0 ? '검색어를 줄이거나 조건을 풀어 보세요.' : '검색어를 줄여 보세요.'}`}
      details={<Chips texts={[`검색어: ${search}`, ...conditions]} />}
      actions={
        <>
          <Button onClick={() => onChange({ search: '' })}>검색어 지우기</Button>
          {conditions.length > 0 && (
            <Button variant="outline" onClick={clearFilter}>
              조건 초기화
            </Button>
          )}
        </>
      }
    />
  )
}

function Chips({ texts }: { texts: string[] }) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-1.5">
      {texts.map((text) => (
        <span key={text} className="rounded-xl bg-muted px-2.5 text-[13px] leading-6 wrap-anywhere text-[#404040]">
          {text}
        </span>
      ))}
    </div>
  )
}
