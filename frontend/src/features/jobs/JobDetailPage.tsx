import { useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'

import { Breadcrumb } from '@/components/Breadcrumb'
import { Card } from '@/components/Card'
import { DeleteDialog } from '@/components/DeleteDialog'
import { FailureToast } from '@/components/FailureToast'
import { ARCHIVE_ICON, Icon, UNARCHIVE_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { Markdown } from '@/components/Markdown'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UndoToast } from '@/components/UndoToast'
import { InterviewSection } from '@/features/interviews/InterviewSection'
import type { Interview } from '@/features/interviews/types'
import { NoteSection } from '@/features/notes/NoteSection'
import type { Note } from '@/features/notes/types'
import { apiDelete, apiPut, type ApiError } from '@/lib/api'
import { daysUntil, formatDeadlineTime, formatFullDate, toApiDate } from '@/lib/date'
import { forgetUnsaved, unsavedKey } from '@/lib/unsavedInput'
import { useAction } from '@/lib/useAction'
import { useApiGet } from '@/lib/useApiGet'

import { JobLoadError } from './JobLoadError'
import { JobDetailLoading } from './JobPlaceholders'
import { JobTabs } from './JobTabs'
import { STATUS_LABELS, STATUS_TARGETS, WORK_TYPE_LABELS } from './labels'
import { formatSalary } from './salary'
import { StatusBadge } from './StatusBadge'
import { StatusPipeline } from './StatusPipeline'
import type { ApplicationStatus, Job, JobStatus } from './types'
import { useJobTab } from './useJobTab'

/** What a company can answer to an application. */
const ANSWERS: ApplicationStatus[] = ['INTERVIEWING', 'OFFER', 'REJECTED']

export function JobDetailPage() {
  const { id } = useParams()
  // The key starts over for another job, instead of showing the previous one while it loads.
  return <JobDetail key={id} id={id!} />
}

function JobDetail({ id }: { id: string }) {
  const { data: job, error, retry } = useApiGet<Job>(`/api/jobs/${id}`)
  const interviews = useApiGet<Interview[]>(`/api/interviews?jobId=${id}`)
  const notes = useApiGet<Note[]>(`/api/notes?jobId=${id}`)

  const location = useLocation()
  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch ?? ''

  if (error) return <JobLoadError error={error} onRetry={retry} />

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <Breadcrumb links={[{ to: `/jobs${listSearch}`, label: '모든 공고' }]} current={job?.jobTitle} />
        {job && <JobActions job={job} interviewCount={interviews.data?.length} noteCount={notes.data?.length} />}
      </div>

      {!job && <JobDetailLoading />}
      {job && <LoadedJob job={job} interviews={interviews} notes={notes} onChanged={retry} />}
    </div>
  )
}

interface Records<T> {
  data?: T[]
  error?: ApiError
  retry: () => void
}

interface LoadedJobProps {
  job: Job
  interviews: Records<Interview>
  notes: Records<Note>
  onChanged: () => void
}

function LoadedJob({ job, interviews, notes, onChanged }: LoadedJobProps) {
  const { tab, setTab } = useJobTab()
  const { failure, dismissFailure, run } = useAction()
  const heading = useRef<HTMLHeadingElement>(null)
  /** What the status was before each change made on this page, for undoing them one by one. */
  const [changes, setChanges] = useState<{ before: JobStatus; message: string }[]>([])

  const fullName = `${job.company.companyName} ${job.jobTitle}`
  const saveStatus = (status: JobStatus) => apiPut(`/api/jobs/${job.id}/status`, status)

  const changeStatus = (appliedStatus: ApplicationStatus) =>
    run(
      async () => {
        const fillsDate = appliedStatus === 'APPLIED' && !job.appliedDate
        const today = toApiDate(new Date())
        const isAnswer = job.appliedStatus === 'APPLIED' && ANSWERS.includes(appliedStatus)
        await saveStatus({
          appliedStatus,
          appliedDate: fillsDate ? today : job.appliedDate,
          firstResponseDate: job.firstResponseDate ?? (isAnswer ? today : null),
        })
        const text = `상태를 ${STATUS_TARGETS[appliedStatus]} ${fillsDate ? '바꾸고 지원일을 오늘로 채웠습니다.' : '바꿨습니다.'}`
        const { firstResponseDate, appliedDate } = job
        const before = { appliedStatus: job.appliedStatus, appliedDate, firstResponseDate }
        setChanges((current) => [...current, { before, message: text }])
        onChanged()
      },
      {
        title: '상태를 바꾸지 못했습니다',
        description: `${fullName} 공고는 아직 ${STATUS_LABELS[job.appliedStatus]} 상태입니다.`,
      },
    )

  const undo = () =>
    run(
      async () => {
        await saveStatus(changes[changes.length - 1].before)
        setChanges((current) => current.slice(0, -1))
        onChanged()
      },
      {
        title: '되돌리지 못했습니다',
        description: `${fullName} 공고는 아직 ${STATUS_LABELS[job.appliedStatus]} 상태입니다.`,
      },
    )

  const setArchived = (archived: boolean) =>
    run(
      async () => {
        await (archived ? apiPut(`/api/jobs/${job.id}/archive`, null) : apiDelete(`/api/jobs/${job.id}/archive`))
        onChanged()
        // The button that was pressed disappears, and the notice about archived jobs is at the top.
        heading.current?.focus({ preventScroll: true })
        document.documentElement.scrollTop = 0
      },
      {
        title: archived ? '공고를 보관하지 못했습니다' : '보관을 해제하지 못했습니다',
        description: `${fullName} 공고는 아직 ${archived ? '보관되지 않았습니다' : '보관되어 있습니다'}.`,
      },
    )

  const jobName = `${job.company.companyName} · ${job.jobTitle}`
  const place = [job.location, job.workType && WORK_TYPE_LABELS[job.workType]].filter(Boolean).join(' · ')

  const description = (
    <LongText
      job={job}
      title="공고 내용"
      text={job.jobDescription}
      isMarkdown
      emptyMessage="저장한 공고 내용이 없습니다."
    />
  )
  const coverLetter = (
    <LongText
      job={job}
      title="자기소개서"
      text={job.coverLetter}
      emptyMessage="아직 자기소개서가 없습니다. 지원할 때 제출한 내용을 붙여 넣어 두세요."
      footer={job.resumeVersion && `보낸 이력서 ${job.resumeVersion}`}
    />
  )
  const interviewSection = <InterviewSection jobId={job.id} jobName={jobName} interviews={interviews} />
  const noteSection = <NoteSection jobId={job.id} jobName={jobName} notes={notes} />

  return (
    <>
      {job.archivedAt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted px-6 py-3">
          <div className="flex min-w-0 flex-[1_1_260px] items-center gap-3">
            <Icon path={ARCHIVE_ICON} className="size-[18px]" />
            <p>
              <strong className="font-semibold">보관된 공고입니다.</strong> 모든 공고의 &lsquo;보관됨&rsquo;에서만 보입니다.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setArchived(false)}>
            <Icon path={UNARCHIVE_ICON} className="size-3.5" />
            보관 해제
          </Button>
        </div>
      )}

      <header className="flex items-center gap-4">
        <JobAvatar id={job.id} title={job.jobTitle} className="size-15 rounded-xl text-2xl" />
        <div className="flex min-w-0 flex-col gap-1">
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-[26px] leading-[1.3] font-semibold tracking-[-0.025em] wrap-anywhere outline-none"
          >
            {job.jobTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to={`/companies/${job.company.id}`} className="wrap-anywhere hover:underline">
              {job.company.companyName}
            </Link>
            <StatusBadge status={job.appliedStatus} />
            {place && <span className="text-muted-foreground">{place}</span>}
          </div>
        </div>
      </header>

      <StatusPipeline job={job} interviews={interviews.data} onChange={changeStatus} />

      <JobTabs
        selected={tab}
        onSelect={setTab}
        interviewCount={interviews.data?.length}
        noteCount={notes.data?.length}
      />

      {tab === 'overview' && (
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
            {description}
            {coverLetter}
            {interviewSection}
            {noteSection}
          </div>
          <aside aria-label="지원 정보와 회사" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <ApplicationCard job={job} />
            <CompanyCard job={job} />
            {!job.archivedAt && <ArchiveCard onArchive={() => setArchived(true)} />}
          </aside>
        </div>
      )}
      {tab === 'description' && description}
      {tab === 'cover' && coverLetter}
      {tab === 'interviews' && interviewSection}
      {tab === 'notes' && noteSection}

      <UndoToast message={failure ? undefined : changes[changes.length - 1]?.message} onUndo={undo} />
      <FailureToast failure={failure} onClose={dismissFailure} />
    </>
  )
}

function JobActions({ job, interviewCount, noteCount }: { job: Job; interviewCount?: number; noteCount?: number }) {
  const navigate = useNavigate()
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteButton = useRef<HTMLButtonElement>(null)

  return (
    <div className="flex gap-2">
      <Button asChild variant="outline">
        <Link to={`/jobs/${job.id}/edit`}>수정</Link>
      </Button>
      <Button ref={deleteButton} variant="outline" className="text-destructive" onClick={() => setIsDeleting(true)}>
        삭제
      </Button>
      <DeleteDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        title="이 공고를 삭제할까요?"
        description={
          <>
            <strong className="font-medium text-foreground">
              {job.company.companyName} {job.jobTitle}
            </strong>{' '}
            {deletionScope(interviewCount, noteCount)} 삭제한 뒤에는 되돌릴 수 없습니다.
          </>
        }
        path={`/api/jobs/${job.id}`}
        onDeleted={() => {
          forgetUnsaved(unsavedKey('Job', job.id))
          return navigate('/jobs', { replace: true })
        }}
        restoreFocus={() => deleteButton.current?.focus()}
      />
    </div>
  )
}

/** Says what goes with the job. The counts are undefined until they are loaded. */
function deletionScope(interviewCount?: number, noteCount?: number): string {
  if (interviewCount === undefined || noteCount === undefined) {
    return '공고와 여기에 기록한 면접, 메모가 모두 삭제됩니다.'
  }
  const records = [interviewCount > 0 && `면접 ${interviewCount}건`, noteCount > 0 && `메모 ${noteCount}건`].filter(Boolean)
  return records.length > 0
    ? `공고와 여기에 기록한 ${records.join(', ')}이 함께 삭제됩니다.`
    : '공고가 삭제됩니다.'
}

interface LongTextProps {
  job: Job
  title: string
  text: string | null
  isMarkdown?: boolean
  emptyMessage: string
  footer?: string | null
}

function LongText({ job, title, text, isMarkdown = false, emptyMessage, footer }: LongTextProps) {
  return (
    <Card
      title={title}
      action={
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to={`/jobs/${job.id}/edit`} aria-label={`${title} 편집`}>
            <Icon path="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" className="size-3.5" />
            편집
          </Link>
        </Button>
      }
    >
      {text && isMarkdown ? (
        <Markdown text={text} />
      ) : text ? (
        <p className="max-w-[62ch] leading-[1.7] wrap-anywhere whitespace-pre-wrap">{text}</p>
      ) : (
        <p className="border-t pt-[13px] text-muted-foreground">{emptyMessage}</p>
      )}
      {footer && <p className="text-[13px] wrap-anywhere text-muted-foreground">{footer}</p>}
    </Card>
  )
}

function ApplicationCard({ job }: { job: Job }) {
  const rows: [string, ReactNode][] = [
    ['상태', <StatusBadge status={job.appliedStatus} />],
    ['지원일', job.appliedDate && formatFullDate(job.appliedDate)],
    ['마감일', job.deadline && <Deadline job={job} deadline={job.deadline} />],
    [
      '공고 URL',
      job.jobUrl && (
        <a href={job.jobUrl} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">
          {job.jobUrl.replace(/^https?:\/\//i, '')}
        </a>
      ),
    ],
    ['출처', job.source],
    ['연봉', formatSalary(job)],
  ]

  return (
    <Card title="지원 정보">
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

/** Time left matters only for saved jobs. The others already have an application. */
function Deadline({ job, deadline }: { job: Job; deadline: string }) {
  const days = daysUntil(deadline)
  const timeLeft = job.appliedStatus !== 'SAVED' ? null : job.expired ? '만료' : days === 0 ? '오늘' : `D-${days}`

  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {timeLeft && <Badge className={timeLeft === '오늘' ? 'text-destructive' : undefined}>{timeLeft}</Badge>}
      {formatFullDate(deadline) + formatDeadlineTime(deadline)}
    </span>
  )
}

function CompanyCard({ job }: { job: Job }) {
  const { company } = job
  const facts = [company.industry, formatSalary(job)].filter(Boolean).join(' · ')

  return (
    <Card title="회사">
      <div className="flex items-center gap-3">
        <JobAvatar id={company.id} title={company.companyName} />
        <div className="flex min-w-0 flex-col leading-5">
          <Link to={`/companies/${company.id}`} className="font-semibold wrap-anywhere hover:underline">
            {company.companyName}
          </Link>
          {facts && <span className="text-[13px] wrap-anywhere text-muted-foreground">{facts}</span>}
        </div>
      </div>
      {company.about ? (
        <p className="leading-[1.65] wrap-anywhere whitespace-pre-wrap">{company.about}</p>
      ) : (
        <p className="text-muted-foreground">저장한 회사 소개가 없습니다.</p>
      )}
    </Card>
  )
}

function ArchiveCard({ onArchive }: { onArchive: () => void }) {
  return (
    <section
      aria-label="이 공고 보관하기"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-6 py-5 shadow-xs"
    >
      <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
        <h2 className="font-semibold">이 공고 보관하기</h2>
        <p className="text-[13px] text-muted-foreground">삭제하지 않고 기본 화면에서만 숨깁니다.</p>
      </div>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={onArchive}>
        <Icon path={ARCHIVE_ICON} className="size-3.5" />
        보관
      </Button>
    </section>
  )
}
