import { Toggle } from '@/components/ui/toggle'

import { JOB_TABS, type JobTab } from './useJobTab'

interface JobTabsProps {
  selected: JobTab
  onSelect: (tab: JobTab) => void
  /** The counts are left out until they are loaded. */
  interviewCount?: number
  noteCount?: number
}

export function JobTabs({ selected, onSelect, interviewCount, noteCount }: JobTabsProps) {
  const withCount = (name: string, count?: number) => (count === undefined ? name : `${name} ${count}개`)
  const labels: Record<JobTab, string> = {
    overview: '개요',
    description: '공고 내용',
    cover: '자기소개서',
    interviews: withCount('면접', interviewCount),
    notes: withCount('메모', noteCount),
  }

  return (
    <div role="group" aria-label="공고 상세 항목" className="flex gap-6 overflow-x-auto border-b">
      {JOB_TABS.map((tab) => (
        // Pressing the selected one again keeps it selected.
        <Toggle key={tab} pressed={tab === selected} onPressedChange={() => onSelect(tab)} className="px-0.5 pt-2.5 pb-2.5">
          {labels[tab]}
        </Toggle>
      ))}
    </div>
  )
}
