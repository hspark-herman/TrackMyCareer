import { useCallback, useRef, type RefObject } from 'react'

import { CLOCK_ICON, COMPANY_ICON, Icon, INTERVIEW_ICON, SEARCH_ICON } from '@/components/Icon'
import { DoneToast } from '@/components/DoneToast'
import { ExportButton } from '@/components/ExportButton'
import { FailureToast } from '@/components/FailureToast'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { Pagination } from '@/components/Pagination'
import { SearchBox } from '@/components/SearchBox'
import { SortSelect } from '@/components/SortSelect'
import { StatePanel } from '@/components/StatePanel'
import { SummaryCard } from '@/components/SummaryCard'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Toggle } from '@/components/ui/toggle'
import { daysUntil } from '@/lib/date'
import { useAction } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'
import { useCsvExport } from '@/lib/useCsvExport'

import { CARD_GRID, CompanyCards } from './CompanyCards'
import { CompanyTable } from './CompanyTable'
import { countActive, twoDigits } from './figures'
import { NewCompanyDialog } from './NewCompanyDialog'
import type { CompanySummary } from './types'
import {
  COMPANY_FILTERS,
  COMPANY_SORTS,
  useCompanyListParams,
  type CompanyFilter,
  type CompanyListParams,
  type CompanySort,
} from './useCompanyListParams'
import { useCompanyView, type CompanyView } from './useCompanyView'

const DUE_SOON_DAYS = 7

const PAGE_SIZES: Record<CompanyView, number> = { card: 9, table: 10 }

const SORT_LABELS: Record<CompanySort, string> = {
  recent: '최근 활동순',
  name: '회사명순',
  jobs: '공고 많은순',
  deadline: '마감 가까운순',
}

const FILTERS: Record<CompanyFilter, { label: string; matches: (company: CompanySummary) => boolean }> = {
  active: { label: '진행 중인 지원 있음', matches: (company) => countActive(company) > 0 },
  interviewing: { label: '면접 진행 중', matches: ({ statusCounts }) => (statusCounts.INTERVIEWING ?? 0) > 0 },
  dueSoon: {
    label: `${DUE_SOON_DAYS}일 안에 마감`,
    matches: ({ nearestDeadline }) => nearestDeadline !== null && daysUntil(nearestDeadline) <= DUE_SOON_DAYS,
  },
  noJobs: { label: '공고 없음', matches: ({ jobCount }) => jobCount === 0 },
}

/** Every company is loaded at once, so search, filters, and sorting need no request. */
export function CompaniesPage() {
  const { data: companies, error, retry } = useApiGet<CompanySummary[]>('/api/companies')
  const heading = useRef<HTMLHeadingElement>(null)

  if (error) return <LoadError error={error} onRetry={retry} />

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-col gap-0.5">
          <h1 ref={heading} tabIndex={-1} className="text-2xl leading-9 font-semibold tracking-[-0.02em] outline-none">
            회사들
          </h1>
          {companies && companies.length > 0 && (
            <p className="text-muted-foreground tabular-nums">
              회사 {companies.length}곳 · 총 공고 {companies.reduce((sum, { jobCount }) => sum + jobCount, 0)}건
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {companies && companies.length > 0 && <CompanyExport companies={companies} />}
          <NewCompanyDialog companies={companies ?? []} onChanged={retry} />
        </div>
      </header>

      {!companies && <CompaniesLoading />}
      {companies?.length === 0 && (
        <StatePanel
          level={2}
          icon={COMPANY_ICON}
          title="아직 등록한 회사가 없습니다"
          description="관심 있는 회사를 등록해 두세요. 공고를 추가할 때 함께 등록할 수도 있습니다."
        />
      )}
      {companies && companies.length > 0 && (
        <>
          <CompanySummaryCards companies={companies} />
          <CompanyList companies={companies} onChanged={retry} heading={heading} />
        </>
      )}
    </div>
  )
}

/** Exports the companies that the list finds, across all pages, in its order. */
function CompanyExport({ companies }: { companies: CompanySummary[] }) {
  const { params } = useCompanyListParams()
  const { isRunning, failure, dismissFailure, run } = useAction()
  const csv = useCsvExport(run, (count) => `회사 ${count}곳을 CSV로 받았습니다.`)
  const found = findCompanies(companies, params)

  return (
    <>
      <ExportButton
        disabled={isRunning || found.length === 0}
        onClick={() => csv.start(`/api/companies/export?ids=${found.map(({ id }) => id).join(',')}`)}
      />
      <DoneToast message={failure ? undefined : csv.message} onClose={csv.clearMessage} />
      <FailureToast failure={failure} onClose={dismissFailure} />
    </>
  )
}

function CompanySummaryCards({ companies }: { companies: CompanySummary[] }) {
  const now = new Date()
  const addedThisMonth = companies.filter(({ createdAt }) => {
    const date = new Date(createdAt)
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
  }).length
  const interviewing = companies.flatMap(({ statusCounts }) => statusCounts.INTERVIEWING ?? [])
  const responses = companies.reduce((sum, { responseCount }) => sum + responseCount, 0)
  const days = companies.reduce((sum, { responseDays }) => sum + responseDays, 0)

  return (
    <section aria-label="회사 요약" className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
      <SummaryCard
        label="등록한 회사"
        value={twoDigits(companies.length)}
        description={`이번 달 +${addedThisMonth}`}
        icon={COMPANY_ICON}
      />
      <SummaryCard
        label="진행 중"
        value={twoDigits(companies.filter((company) => countActive(company) > 0).length)}
        description="진행 중인 지원이 있는 회사"
        icon="M3 12h4l3-8 4 16 3-8h4"
      />
      <SummaryCard
        label="면접 진행"
        value={twoDigits(interviewing.length)}
        description={`공고 ${interviewing.reduce((sum, count) => sum + count, 0)}건에서`}
        icon={INTERVIEW_ICON}
      />
      <SummaryCard
        label="평균 응답"
        value={responses > 0 ? `${Math.round((days / responses) * 10) / 10}일` : '–'}
        description="지원 후 첫 회신까지"
        icon={CLOCK_ICON}
      />
    </section>
  )
}

interface CompanyListProps {
  companies: CompanySummary[]
  onChanged: () => void
  heading: RefObject<HTMLHeadingElement | null>
}

function CompanyList({ companies, onChanged, heading }: CompanyListProps) {
  const { params, update } = useCompanyListParams()
  const [view, setView] = useCompanyView()
  const search = useCallback((text: string) => update({ search: text }, { replace: true }), [update])

  const found = findCompanies(companies, params)
  const size = PAGE_SIZES[view]
  const totalPages = Math.ceil(found.length / size)
  // The page in the URL can be past the end, for example after a company was deleted.
  const page = Math.min(params.page, Math.max(totalPages, 1)) - 1
  const List = view === 'card' ? CompanyCards : CompanyTable

  function changeView(next: CompanyView) {
    setView(next)
    // The pages of the other view hold other companies.
    if (params.page > 1) update({ page: 1 }, { replace: true })
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox
          label="회사명 검색"
          placeholder="회사명 검색"
          search={params.search}
          isLive
          onSearch={search}
          className="max-w-90 flex-[1_1_240px]"
        />
        <div className="flex flex-auto flex-wrap justify-end gap-2">
          <SortSelect
            value={params.sort}
            onChange={(sort) => update({ sort })}
            options={COMPANY_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
          />
          <FilterMenu filters={params.filters} onChange={(filters) => update({ filters })} />
          <div role="group" aria-label="보기 방식" className="flex gap-0.5 rounded-[9px] bg-muted p-[3px]">
            <Toggle
              variant="segment"
              className="gap-1.5"
              pressed={view === 'card'}
              onPressedChange={() => changeView('card')}
            >
              <Icon path="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
              카드
            </Toggle>
            <Toggle
              variant="segment"
              className="gap-1.5"
              pressed={view === 'table'}
              onPressedChange={() => changeView('table')}
            >
              <Icon path="M3 5h18v14H3zM3 10h18M3 15h18M9 5v14" />표
            </Toggle>
          </div>
        </div>
      </div>

      {found.length > 0 ? (
        <>
          <List
            shown={found.slice(page * size, (page + 1) * size)}
            companies={companies}
            onChanged={onChanged}
            fallbackFocus={heading}
          />
          <Pagination
            page={{ page, size, totalElements: found.length, totalPages }}
            unit="곳"
            onPageChange={(page) => update({ page })}
          />
        </>
      ) : (
        <StatePanel
          level={2}
          icon={SEARCH_ICON}
          title="조건에 맞는 회사가 없습니다"
          description="검색어나 필터를 바꿔 보세요."
          actions={
            <Button
              variant="outline"
              onClick={() => {
                update({ search: '', filters: [] })
                // The button that was pressed disappears.
                heading.current?.focus({ preventScroll: true })
              }}
            >
              조건 초기화
            </Button>
          }
        />
      )}
    </>
  )
}

interface FilterMenuProps {
  filters: CompanyFilter[]
  onChange: (filters: CompanyFilter[]) => void
}

function FilterMenu({ filters, onChange }: FilterMenuProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="px-3.5">
          <Icon path="M4 5h16l-6 8v6l-4-2v-4z" />
          필터
          {filters.length > 0 && (
            <span className="min-w-5 rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground tabular-nums">
              {filters.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent role="group" aria-label="회사 필터" align="end" className="w-50 p-1">
        {COMPANY_FILTERS.map((filter) => (
          <label key={filter} className="flex h-[34px] cursor-pointer items-center gap-2.5 rounded-sm px-2.5 hover:bg-accent">
            <Checkbox
              checked={filters.includes(filter)}
              onCheckedChange={(checked) =>
                onChange(COMPANY_FILTERS.filter((other) => (other === filter ? checked === true : filters.includes(other))))
              }
            />
            {FILTERS[filter].label}
          </label>
        ))}
      </PopoverContent>
    </Popover>
  )
}

function CompaniesLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="flex h-[125px] flex-col justify-between rounded-xl border bg-card p-5 shadow-xs">
            <Skeleton className="w-20" />
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className={CARD_GRID}>
        {[1, 2, 3, 4, 5, 6].map((card) => (
          <div key={card} className="flex h-[218px] flex-col gap-6 rounded-xl border bg-card p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="flex flex-col gap-3">
                <Skeleton className="w-24" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-2 w-full" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

/** The API returns the companies by name, and those that compare as equal keep that order. */
function findCompanies(companies: CompanySummary[], { search, filters, sort }: CompanyListParams): CompanySummary[] {
  const text = search.toLowerCase()
  return companies
    .filter(
      (company) =>
        company.companyName.toLowerCase().includes(text) && filters.every((filter) => FILTERS[filter].matches(company)),
    )
    .sort(COMPARE[sort])
}

const COMPARE: Record<CompanySort, (a: CompanySummary, b: CompanySummary) => number> = {
  recent: (a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt),
  name: (a, b) => a.companyName.localeCompare(b.companyName, 'ko'),
  jobs: (a, b) => b.jobCount - a.jobCount,
  deadline: (a, b) => {
    if (!a.nearestDeadline || !b.nearestDeadline) return a.nearestDeadline ? -1 : b.nearestDeadline ? 1 : 0
    return a.nearestDeadline.localeCompare(b.nearestDeadline)
  },
}
