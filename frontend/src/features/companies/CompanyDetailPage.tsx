import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { Breadcrumb } from '@/components/Breadcrumb'
import { Card } from '@/components/Card'
import { DeleteDialog } from '@/components/DeleteDialog'
import { ErrorNotice } from '@/components/ErrorNotice'
import { Icon, PLUS_ICON, SEARCH_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { StatePanel } from '@/components/StatePanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ResultText } from '@/features/interviews/ResultText'
import type { Interview } from '@/features/interviews/types'
import { WORK_TYPE_LABELS } from '@/features/jobs/labels'
import { formatSalary } from '@/features/jobs/salary'
import { StatusBadge } from '@/features/jobs/StatusBadge'
import type { JobSummary } from '@/features/jobs/types'
import type { Note } from '@/features/notes/types'
import type { ApiError } from '@/lib/api'
import {
  formatDate,
  formatDateTime,
  formatDateWithWeekday,
  formatDayDistance,
  formatDeadlineTime,
  formatFullDate,
  formatTimestampWithTime,
  parseDateTime,
  toApiDate,
} from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'
import { useNow } from '@/lib/useNow'
import { cn } from '@/lib/utils'

import { companyDeletion } from './companyDeletion'
import { EditCompanyDialog } from './EditCompanyDialog'
import { countActive, formatActivity, formatCompanySalary, formatDue, twoDigits } from './figures'
import { ActiveBadge, JobProgress } from './JobProgress'
import type { CompanySummary } from './types'

export function CompanyDetailPage() {
  const { id } = useParams()
  // The key starts over for another company, instead of showing the previous one while it loads.
  return <CompanyDetail key={id} id={id!} />
}

function CompanyDetail({ id }: { id: string }) {
  const { data: company, error, retry } = useApiGet<CompanySummary>(`/api/companies/${id}`)
  const jobs = useApiGet<JobSummary[]>(`/api/companies/${id}/jobs`)
  const interviews = useApiGet<Interview[]>(`/api/interviews?companyId=${id}`)
  const notes = useApiGet<Note[]>(`/api/notes?companyId=${id}`)
  const now = useNow()

  // The server answers 400 when the id in the address is not a number.
  if (error?.status === 404 || error?.status === 400) return <CompanyNotFound />
  if (error) return <LoadError error={error} onRetry={retry} />

  const sorted = interviews.data && sortInterviews(interviews.data, now)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <Breadcrumb links={[{ to: '/companies', label: '회사들' }]} current={company?.companyName} />
        {company && <CompanyActions company={company} onChanged={retry} />}
      </div>

      {!company && <CompanyDetailLoading />}
      {company && (
        <>
          <header className="flex items-center gap-4">
            <JobAvatar id={company.id} title={company.companyName} className="size-15 rounded-xl text-2xl" />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-[26px] leading-[1.3] font-semibold tracking-[-0.025em] wrap-anywhere">
                {company.companyName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {company.industry && <span className="wrap-anywhere">{company.industry}</span>}
                <ActiveBadge company={company} />
                <span className="text-muted-foreground">최근 활동 {formatActivity(company.lastActivityAt)}</span>
              </div>
            </div>
          </header>

          <Figures company={company} interviews={sorted} />

          <div className="flex flex-wrap items-start gap-4">
            <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
              <JobsCard company={company} jobs={jobs} />
              <RecordsCard
                title="면접"
                records={{ ...interviews, data: sorted }}
                emptyMessage="기록한 면접이 없습니다."
                render={(interview) => <InterviewRow key={interview.id} interview={interview} />}
              />
            </div>
            <aside aria-label="회사 정보와 메모" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <AboutCard company={company} />
              <RecordsCard
                title="메모"
                records={notes}
                emptyMessage="아직 메모가 없습니다."
                render={(note) => <NoteRow key={note.id} note={note} />}
              />
            </aside>
          </div>
        </>
      )}
    </div>
  )
}

function CompanyActions({ company, onChanged }: { company: CompanySummary; onChanged: () => void }) {
  const navigate = useNavigate()
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete'>()
  const editButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const close = () => setOpenDialog(undefined)

  return (
    <div className="flex gap-2">
      <Button ref={editButton} variant="outline" onClick={() => setOpenDialog('edit')}>
        수정
      </Button>
      <Button ref={deleteButton} variant="outline" className="text-destructive" onClick={() => setOpenDialog('delete')}>
        삭제
      </Button>
      <EditCompanyDialog
        company={company}
        isOpen={openDialog === 'edit'}
        onClose={close}
        onSaved={onChanged}
        restoreFocus={() => editButton.current?.focus()}
      />
      <DeleteDialog
        isOpen={openDialog === 'delete'}
        onClose={close}
        {...companyDeletion(company, () => navigate('/companies', { replace: true }))}
        restoreFocus={() => deleteButton.current?.focus()}
      />
    </div>
  )
}

interface ListedInterview extends Interview {
  isUpcoming: boolean
}

/** Upcoming interviews start with the nearest, and past ones follow with the latest first. */
function sortInterviews(interviews: Interview[], now: Date): ListedInterview[] {
  const listed = interviews.map((interview) => ({ ...interview, isUpcoming: parseDateTime(interview.interviewAt) >= now }))
  return [
    ...listed.filter(({ isUpcoming }) => isUpcoming),
    ...listed.filter(({ isUpcoming }) => !isUpcoming).reverse(),
  ]
}

function Figures({ company, interviews }: { company: CompanySummary; interviews?: ListedInterview[] }) {
  const { jobCount, statusCounts, nearestDeadline } = company
  const { OFFER, INTERVIEWING, APPLIED, SAVED } = statusCounts
  const active = [OFFER && `오퍼 ${OFFER}`, INTERVIEWING && `면접 ${INTERVIEWING}`, APPLIED && `지원 ${APPLIED}`]
  const next = interviews?.[0]

  return (
    <section aria-label="회사 요약" className="grid grid-cols-[repeat(auto-fit,minmax(min(160px,100%),1fr))] gap-4">
      <Figure label="공고" value={twoDigits(jobCount)} description="등록한 공고" />
      <Figure
        label="진행 중"
        value={twoDigits(countActive(company))}
        description={active.filter(Boolean).join(' · ') || '진행 중인 지원 없음'}
      />
      <Figure
        label="면접"
        value={interviews ? twoDigits(interviews.length) : '–'}
        description={
          next
            ? `${next.isUpcoming ? '다음' : '지난'} 면접 ${formatDayDistance(next.interviewAt)}`
            : interviews && '기록한 면접 없음'
        }
      />
      <Figure
        label="가까운 마감"
        value={nearestDeadline ? formatDue(nearestDeadline) : '–'}
        description={
          nearestDeadline
            ? formatDateWithWeekday(nearestDeadline) + formatDeadlineTime(nearestDeadline)
            : SAVED
              ? '마감이 남은 공고 없음'
              : '저장해 둔 공고 없음'
        }
      />
    </section>
  )
}

function Figure({ label, value, description }: { label: string; value: string; description?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border bg-card px-5 py-4 shadow-xs">
      <h2 className="font-medium">{label}</h2>
      <span className="text-[26px] leading-[1.3] font-semibold tracking-[-0.025em] tabular-nums">{value}</span>
      <span className="min-h-5 text-[13px] text-muted-foreground">{description}</span>
    </div>
  )
}

interface Records<T> {
  data?: T[]
  error?: ApiError
  retry: () => void
}

interface RecordsCardProps<T> {
  title: string
  records: Records<T>
  emptyMessage: string
  action?: ReactNode
  /** Shown above the list. */
  summary?: ReactNode
  /** Returns a list item. */
  render: (record: T) => ReactNode
  listClassName?: string
}

function RecordsCard<T>({ title, records, emptyMessage, action, summary, render, listClassName }: RecordsCardProps<T>) {
  return (
    <Card title={title} count={records.data?.length} action={action}>
      {records.error && <ErrorNotice error={records.error} onRetry={records.retry} />}
      {!records.error && !records.data && (
        <Loading label={`${title} 목록을 불러오는 중입니다`} className="flex flex-col gap-3 border-t py-4">
          <Skeleton className="w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </Loading>
      )}
      {records.data?.length === 0 && <p className="border-t pt-[13px] text-muted-foreground">{emptyMessage}</p>}
      {records.data && records.data.length > 0 && (
        <>
          {summary}
          <ul className={listClassName}>{records.data.map(render)}</ul>
        </>
      )}
    </Card>
  )
}

function JobsCard({ company, jobs }: { company: CompanySummary; jobs: Records<JobSummary> }) {
  return (
    <RecordsCard
      title="공고"
      records={jobs}
      emptyMessage="아직 이 회사의 공고가 없습니다. 관심 있는 공고를 추가해 두세요."
      action={
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to={`/jobs/new?companyId=${company.id}`}>
            <Icon path={PLUS_ICON} className="size-3.5" />
            공고 추가
          </Link>
        </Button>
      }
      summary={
        <div className="flex flex-col gap-2">
          <JobProgress company={company} showsOffers />
        </div>
      }
      render={(job) => <JobRow key={job.id} job={job} />}
      listClassName="-mb-5"
    />
  )
}

function JobRow({ job }: { job: JobSummary }) {
  const place = [job.location, job.workType && WORK_TYPE_LABELS[job.workType]].filter(Boolean).join(' · ')
  const date = job.appliedDate
    ? `지원일 ${formatDate(job.appliedDate)}`
    : job.deadline && `마감일 ${formatDate(job.deadline)}`

  return (
    <li className="-mx-6 flex items-center gap-4 border-t px-6 py-3.5 last:rounded-b-xl hover:bg-[#fafafa]">
      <JobAvatar id={job.id} title={job.jobTitle} />
      <div className="flex min-w-0 flex-1 flex-col gap-1 leading-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link to={`/jobs/${job.id}`} className="font-medium wrap-anywhere hover:underline">
            {job.jobTitle}
          </Link>
          <StatusBadge status={job.appliedStatus} />
          {job.archivedAt && <Badge>보관됨</Badge>}
          {!job.archivedAt && job.expired && <Badge>만료</Badge>}
        </div>
        {place && <span className="text-[13px] wrap-anywhere text-muted-foreground">{place}</span>}
      </div>
      <div className="flex max-w-1/2 flex-col gap-1 text-right leading-5 tabular-nums">
        <span>{formatSalary(job) ?? '–'}</span>
        {date && <span className="text-[13px] text-muted-foreground">{date}</span>}
      </div>
    </li>
  )
}

function InterviewRow({ interview }: { interview: ListedInterview }) {
  const { jobId, jobTitle, title, interviewAt, isUpcoming, result } = interview

  return (
    <li className="flex items-center gap-3.5 border-t py-3.5">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 wrap-anywhere">
        <span className="font-medium">{title}</span>
        <Link to={`/jobs/${jobId}?tab=interviews`} className="text-[13px] text-muted-foreground hover:underline">
          {jobTitle}
        </Link>
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 text-right tabular-nums">
        <span>{formatDateTime(interviewAt)}</span>
        <span className={cn('text-[13px]', isUpcoming ? 'text-brand' : 'text-muted-foreground')}>
          {formatDayDistance(interviewAt)} - {isUpcoming ? '예정' : <ResultText result={result} />}
        </span>
      </div>
    </li>
  )
}

function NoteRow({ note: { jobId, jobTitle, note, createdAt } }: { note: Note }) {
  return (
    <li className="flex flex-col gap-1 border-t py-3.5">
      <span className="text-[13px] wrap-anywhere text-muted-foreground tabular-nums">
        {formatTimestampWithTime(createdAt)} - {formatActivity(createdAt)} ·{' '}
        <Link to={`/jobs/${jobId}?tab=notes`} className="hover:underline">
          {jobTitle}
        </Link>
      </span>
      <p className="wrap-anywhere whitespace-pre-wrap">{note}</p>
    </li>
  )
}

function AboutCard({ company }: { company: CompanySummary }) {
  const rows = [
    ['업종', company.industry],
    ['연봉', formatCompanySalary(company)],
    ['등록일', formatFullDate(toApiDate(new Date(company.createdAt)))],
  ]

  return (
    <Card title="회사 소개">
      {company.about ? (
        <p className="leading-[1.65] wrap-anywhere whitespace-pre-wrap">{company.about}</p>
      ) : (
        <p className="text-muted-foreground">저장한 회사 소개가 없습니다.</p>
      )}
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-t py-2.5">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right wrap-anywhere">{value || '–'}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function CompanyNotFound() {
  return (
    <StatePanel
      icon={SEARCH_ICON}
      title="회사를 찾을 수 없습니다"
      description="삭제되었거나 주소가 잘못되었습니다."
      actions={
        <Button asChild>
          <Link to="/companies">모든 회사 보기</Link>
        </Button>
      }
    />
  )
}

function CompanyDetailLoading() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Skeleton className="size-15 rounded-xl" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="w-56" />
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(160px,100%),1fr))] gap-4">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="flex h-28 flex-col justify-between rounded-xl border bg-card px-5 py-4 shadow-xs">
            <Skeleton className="w-14" />
            <Skeleton className="h-6 w-10" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
      <div className="flex h-60 flex-col gap-4 rounded-xl border bg-card px-6 py-5 shadow-xs">
        <Skeleton className="w-20" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="w-3/5" />
      </div>
    </Loading>
  )
}
