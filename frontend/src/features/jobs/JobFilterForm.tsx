import { useCallback, useState } from 'react'

import { Icon } from '@/components/Icon'
import { OptionSelect } from '@/components/OptionSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTypedText } from '@/lib/useTypedText'

import { WORK_TYPE_LABELS } from './labels'
import {
  DEADLINE_LABELS,
  filtersOf,
  NO_FILTERS,
  type JobFilterOptions,
  type JobFilters,
  type Option,
} from './useJobFilterOptions'

interface JobFilterFormProps {
  filters: JobFilters
  options: JobFilterOptions
  onChange: (filters: Partial<JobFilters>, options?: { replace?: boolean }) => void
}

/** The conditions of the job list. Each one filters as soon as it changes. */
export function JobFilterForm({ filters, options, onChange }: JobFilterFormProps) {
  const [resets, setResets] = useState(0)
  const { companyId, source, workType, deadline } = filtersOf(filters)

  return (
    <form aria-label="검색 조건" className="flex flex-wrap gap-2" onSubmit={(event) => event.preventDefault()}>
      <FilterSelect
        label="회사 조건"
        all="회사 전체"
        value={companyId}
        options={options.companies}
        emptyMessage={options.companyMessage}
        onChange={(value) => onChange({ companyId: value })}
      />
      <FilterSelect
        label="출처 조건"
        all="출처 전체"
        value={source}
        options={options.sources}
        emptyMessage={options.sourceMessage}
        onChange={(value) => onChange({ source: value })}
      />
      <FilterSelect
        label="근무 형태 조건"
        all="근무 형태 전체"
        value={workType}
        options={toOptions(WORK_TYPE_LABELS)}
        onChange={(value) => onChange({ workType: value as JobFilters['workType'] })}
      />
      {/* A new field also drops text that was typed but has not filtered the list yet. */}
      <LocationInput key={resets} location={filters.location} onChange={onChange} />
      <FilterSelect
        label="마감일 조건"
        all="마감일 전체"
        value={deadline}
        options={toOptions(DEADLINE_LABELS)}
        onChange={(value) => onChange({ deadline: value as JobFilters['deadline'] })}
      />
      <Button
        variant="ghost"
        className="px-3"
        onClick={() => {
          setResets((count) => count + 1)
          onChange(NO_FILTERS)
        }}
      >
        <Icon path="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" />
        초기화
      </Button>
    </form>
  )
}

const BOX = 'min-w-0 flex-[1_1_150px]'

interface FilterSelectProps {
  label: string
  /** The choice that filters nothing. */
  all: string
  value: string
  options: Option[]
  emptyMessage?: string
  onChange: (value: string) => void
}

function FilterSelect({ label, all, value, options, emptyMessage, onChange }: FilterSelectProps) {
  return (
    <div className={BOX}>
      <OptionSelect
        aria-label={label}
        className="border-button-border"
        value={value}
        onValueChange={onChange}
        options={options}
        placeholder={all}
        isClearable
        isEmptyFirst
        emptyMessage={emptyMessage}
      />
    </div>
  )
}

function LocationInput({ location, onChange }: { location: string; onChange: JobFilterFormProps['onChange'] }) {
  // Not every pause in typing is a page to go back to.
  const onApply = useCallback((text: string) => onChange({ location: text }, { replace: true }), [onChange])
  const { value, setValue } = useTypedText({ applied: location, onApply, isLive: true })

  return (
    <Input
      type="text"
      aria-label="근무지 조건"
      placeholder="근무지 입력"
      className={`${BOX} w-auto border-button-border`}
      value={value}
      onChange={(event) => setValue(event.target.value)}
    />
  )
}

const toOptions = (labels: Record<string, string>): Option[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }))
