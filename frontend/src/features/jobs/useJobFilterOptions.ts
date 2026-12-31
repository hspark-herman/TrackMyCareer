import type { CompanySummary } from '@/features/companies/types'
import { useApiGet } from '@/lib/useApiGet'

import { WORK_TYPE_LABELS } from './labels'
import type { WorkType } from './types'

/** The periods of deadlines that the API knows. */
export const DEADLINE_LABELS = {
  TODAY: '오늘 마감',
  WITHIN_7_DAYS: '7일 안에 마감',
  WITHIN_30_DAYS: '30일 안에 마감',
  PASSED: '마감 지남',
  NONE: '마감일 없음',
}

/** The conditions besides the search and the status. An empty value matches every job. */
export interface JobFilters {
  companyId: string
  source: string
  workType: WorkType | ''
  location: string
  deadline: keyof typeof DEADLINE_LABELS | ''
}

export const NO_FILTERS: JobFilters = { companyId: '', source: '', workType: '', location: '', deadline: '' }

/** Picks the filters out of anything that has them. */
export const filtersOf = ({ companyId, source, workType, location, deadline }: JobFilters): JobFilters => ({
  companyId,
  source,
  workType,
  location,
  deadline,
})

export const hasFilters = (filters: JobFilters) => Object.values(filtersOf(filters)).some(Boolean)

export interface Option {
  value: string
  label: string
}

export interface JobFilterOptions {
  companies: Option[]
  sources: Option[]
  /** Said in place of choices that could not be loaded. */
  companyMessage: string
  sourceMessage: string
}

const FAILED = '선택지를 불러오지 못했습니다.'

/** Loads the companies and the sources in use. A selected one that is missing there is added. */
export function useJobFilterOptions({ companyId, source }: JobFilters): JobFilterOptions {
  const companies = useApiGet<CompanySummary[]>('/api/companies')
  const sources = useApiGet<string[]>('/api/jobs/sources')
  const companyOptions = (companies.data ?? []).map(({ id, companyName }) => ({ value: String(id), label: companyName }))

  return {
    companies: withSelected(companyOptions, companyId, companies.isLoading ? '불러오는 중' : '알 수 없는 회사'),
    sources: withSelected(
      (sources.data ?? []).map((name) => ({ value: name, label: name })),
      source,
      source,
    ),
    companyMessage: companies.error ? FAILED : '등록한 회사가 없습니다.',
    sourceMessage: sources.error ? FAILED : '출처를 입력한 공고가 없습니다.',
  }
}

function withSelected(options: Option[], value: string, label: string): Option[] {
  return !value || options.some((option) => option.value === value) ? options : [...options, { value, label }]
}

/** Says what each filter that is set asks for, as in "근무 형태: 원격". */
export function describeFilters(filters: JobFilters, { companies }: JobFilterOptions): string[] {
  const { companyId, source, workType, location, deadline } = filters
  return [
    companyId && `회사: ${companies.find(({ value }) => value === companyId)?.label}`,
    source && `출처: ${source}`,
    workType && `근무 형태: ${WORK_TYPE_LABELS[workType]}`,
    location && `근무지: ${location}`,
    deadline && `마감일: ${DEADLINE_LABELS[deadline]}`,
  ].filter(Boolean)
}
