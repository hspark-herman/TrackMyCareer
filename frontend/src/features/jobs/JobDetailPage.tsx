import { useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'

import { DeleteDialog } from '@/components/DeleteDialog'
import { ErrorNotice } from '@/components/ErrorNotice'
import { Button } from '@/components/ui/button'
import { InterviewSection } from '@/features/interviews/InterviewSection'
import type { Interview } from '@/features/interviews/types'
import { NoteSection } from '@/features/notes/NoteSection'
import type { Note } from '@/features/notes/types'
import { formatFullDate } from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'

import { WORK_TYPE_LABELS } from './labels'
import { StatusLabel } from './StatusLabel'
import type { Job } from './types'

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

  const jobName = job && `${job.company.companyName} · ${job.jobTitle}`

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/jobs${listSearch}`}
            className="inline-flex h-[38px] items-center gap-1.5 text-muted-foreground hover:underline"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
            전체 공고
          </Link>
          {job && <JobActions job={job} interviewCount={interviews.data?.length} noteCount={notes.data?.length} />}
        </div>
        {job && <JobSummaryHeader job={job} />}
      </header>

      {error && <ErrorNotice message={error} onRetry={retry} />}
      {!error && !job && (
        <p role="status" className="text-muted-foreground">
          공고를 불러오는 중입니다.
        </p>
      )}

      {job && jobName && (
        <div className="flex flex-wrap items-start gap-x-18 gap-y-12">
          <div className="flex min-w-0 flex-[3_1_440px] flex-col gap-12">
            <LongText title="공고 내용" text={job.jobDescription} emptyMessage="저장한 공고 내용이 없습니다." />
            <LongText title="자기소개서" text={job.coverLetter} emptyMessage="저장한 자기소개서가 없습니다." />
          </div>
          <aside className="flex min-w-0 flex-[2_1_280px] flex-col gap-10">
            <InterviewSection jobId={job.id} jobName={jobName} interviews={interviews} />
            <NoteSection jobId={job.id} jobName={jobName} notes={notes} />
            <section className="flex flex-col gap-3">
              <h2 className="flex min-h-8 items-center text-base font-semibold tracking-[-0.01em]">회사</h2>
              <p className="border-t pt-[13px] leading-[1.7] wrap-anywhere whitespace-pre-wrap">
                {job.company.about ?? <span className="text-muted-foreground">저장한 회사 소개가 없습니다.</span>}
              </p>
            </section>
          </aside>
        </div>
      )}
    </div>
  )
}

function JobActions({ job, interviewCount, noteCount }: { job: Job; interviewCount?: number; noteCount?: number }) {
  const navigate = useNavigate()
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteButton = useRef<HTMLButtonElement>(null)

  return (
    <div className="flex gap-2">
      <Button asChild variant="outline" className="px-4">
        <Link to={`/jobs/${job.id}/edit`}>수정</Link>
      </Button>
      <Button
        ref={deleteButton}
        variant="outline"
        className="px-4 text-destructive"
        onClick={() => setIsDeleting(true)}
      >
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
        onDeleted={() => navigate('/jobs', { replace: true })}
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

function JobSummaryHeader({ job }: { job: Job }) {
  const facts: [string, ReactNode][] = [
    ['지원일', job.appliedDate && formatFullDate(job.appliedDate)],
    ['마감일', job.deadline && `${formatFullDate(job.deadline)}${job.expired ? ' (만료)' : ''}`],
    ['근무 형태', job.workType && WORK_TYPE_LABELS[job.workType]],
    ['지역', job.location],
    ['연봉', job.salaryRange],
    ['출처', job.source],
    ['이력서', job.resumeVersion],
  ]
  const filledFacts = facts.filter(([, value]) => value)

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl leading-[1.2] font-semibold tracking-[-0.035em] wrap-anywhere">{job.jobTitle}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
          <span>{job.company.companyName}</span>
          <span className={job.appliedStatus === 'INTERVIEWING' ? 'font-medium text-brand' : 'font-medium'}>
            <StatusLabel status={job.appliedStatus} />
          </span>
          {job.jobUrl && (
            <a
              href={job.jobUrl}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 break-all text-muted-foreground underline underline-offset-4"
            >
              {job.jobUrl.replace(/^https?:\/\//i, '')}
            </a>
          )}
        </div>
      </div>
      {filledFacts.length > 0 && (
        <dl className="flex flex-wrap gap-x-9 gap-y-4 border-y py-5">
          {filledFacts.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-[13px] text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

function LongText({ title, text, emptyMessage }: { title: string; text: string | null; emptyMessage: string }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-semibold tracking-[-0.01em]">{title}</h2>
      {text ? (
        <p className="max-w-[62ch] text-[15px] leading-[1.75] wrap-anywhere whitespace-pre-wrap">{text}</p>
      ) : (
        <p className="text-muted-foreground">{emptyMessage}</p>
      )}
    </section>
  )
}
