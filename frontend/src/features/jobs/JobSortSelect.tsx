import { SortSelect } from '@/components/SortSelect'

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
    <SortSelect
      value={sort}
      onChange={onSortChange}
      options={JOB_SORTS[archived ? 'archived' : 'active'].map((value) => ({ value, label: LABELS[value] }))}
    />
  )
}
