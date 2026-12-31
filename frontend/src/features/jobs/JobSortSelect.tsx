import { SortSelect } from '@/components/SortSelect'

import { JOB_SORTS, type JobListView, type JobSort } from './useJobListParams'

const LABELS: Record<JobSort, string> = {
  'deadline,asc': '마감일 빠른순',
  'deadline,desc': '마감일 늦은순',
  'archivedAt,desc': '최근 보관순',
  'archivedAt,asc': '오래전 보관순',
  'savedAt,desc': '최근 저장순',
  'savedAt,asc': '오래전 저장순',
}

interface JobSortSelectProps {
  view: JobListView
  sort: JobSort
  onSortChange: (sort: JobSort) => void
}

export function JobSortSelect({ view, sort, onSortChange }: JobSortSelectProps) {
  return (
    <SortSelect
      value={sort}
      onChange={onSortChange}
      options={JOB_SORTS[view].map((value) => ({ value, label: LABELS[value] }))}
    />
  )
}
