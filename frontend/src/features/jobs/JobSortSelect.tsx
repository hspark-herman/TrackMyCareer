import { Icon } from '@/components/Icon'
import { OptionSelect } from '@/components/OptionSelect'

import { JOB_SORTS, type JobSort } from './useJobListParams'

const LABELS: Record<JobSort, string> = {
  'deadline,asc': '마감일 빠른순',
  'deadline,desc': '마감일 늦은순',
  'archivedAt,desc': '최근 보관순',
  'archivedAt,asc': '오래전 보관순',
}

interface JobSortSelectProps {
  archived: boolean
  sort: JobSort
  onSortChange: (sort: JobSort) => void
}

export function JobSortSelect({ archived, sort, onSortChange }: JobSortSelectProps) {
  return (
    <div className="relative w-[164px]">
      <Icon
        path="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"
        className="pointer-events-none absolute top-2.5 left-3 text-muted-foreground"
      />
      <OptionSelect
        aria-label="정렬 기준"
        className="border-button-border pl-9 font-medium"
        value={sort}
        onValueChange={(value) => onSortChange(value as JobSort)}
        options={JOB_SORTS[archived ? 'archived' : 'active'].map((value) => ({ value, label: LABELS[value] }))}
        placeholder="정렬 기준"
      />
    </div>
  )
}
