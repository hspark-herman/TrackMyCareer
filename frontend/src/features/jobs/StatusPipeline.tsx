import type { ReactNode } from 'react'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import type { Interview } from '@/features/interviews/types'
import { daysUntil, formatDate, formatTimestamp } from '@/lib/date'
import { cn } from '@/lib/utils'

import { STATUS_LABELS, STATUS_TARGETS } from './labels'
import type { ApplicationStatus, Job } from './types'

const STEPS = ['SAVED', 'APPLIED', 'INTERVIEWING', 'OFFER'] as const

type Look = 'done' | 'current' | 'upcoming' | 'offer' | 'rejected' | 'withdrawn'

interface Step {
  label: string
  note: string
  look: Look
  isUrgent?: boolean
}

interface StatusPipelineProps {
  job: Job
  /** Oldest first. Undefined until they are loaded. */
  interviews?: Interview[]
  onChange: (status: ApplicationStatus) => void
}

/** Shows how far an application has come, and moves it on, ends it, or brings it back. */
export function StatusPipeline({ job, interviews, onChange }: StatusPipelineProps) {
  const isEnded = job.appliedStatus === 'REJECTED' || job.appliedStatus === 'WITHDRAWN'
  const steps = isEnded ? endedSteps(job, interviews) : activeSteps(job, interviews)
  const next = isEnded ? undefined : STEPS[STEPS.findIndex((step) => step === job.appliedStatus) + 1]

  return (
    <section
      aria-label="지원 진행 단계"
      className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-xl border bg-card px-6 py-4.5 shadow-xs"
    >
      <ol className="flex min-w-0 flex-[1_1_560px] gap-3 overflow-x-auto p-[5px]">
        {steps.map((step, index) => (
          <StepItem key={step.label} step={step} number={index + 1} />
        ))}
      </ol>
      <div role="group" aria-label="상태 변경" className="flex flex-wrap gap-2">
        {isEnded ? (
          // The status to go back to depends on whether there are interviews.
          <StatusButton disabled={!interviews} onClick={() => onChange(statusBeforeEnding(job, interviews ?? []))}>
            상태 되돌리기
          </StatusButton>
        ) : (
          <>
            {job.appliedStatus !== 'SAVED' && (
              <>
                <StatusButton onClick={() => onChange('REJECTED')}>불합격</StatusButton>
                <StatusButton onClick={() => onChange('WITHDRAWN')}>지원 취소</StatusButton>
              </>
            )}
            {next && (
              <Button size="sm" onClick={() => onChange(next)}>
                {STATUS_TARGETS[next]} 변경
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function StatusButton(props: { disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return <Button variant="outline" size="sm" {...props} />
}

function activeSteps(job: Job, interviews?: Interview[]): Step[] {
  const current = STEPS.findIndex((step) => step === job.appliedStatus)

  return STEPS.map((step, index) => {
    const label = STATUS_LABELS[step]
    if (index > current) {
      if (step === 'APPLIED' && job.deadline) return { label, look: 'upcoming', ...deadlineNote(job.deadline, job.expired) }
      return { label, look: 'upcoming', note: index === current + 1 ? '다음 단계' : '–' }
    }
    const date = storedDate(step, job, interviews)
    if (index < current) return { label, look: 'done', note: date ?? '–' }
    const note = date && step === 'INTERVIEWING' ? `${date}부터` : date
    return { label, look: step === 'OFFER' ? 'offer' : 'current', note: note ?? '현재 단계' }
  })
}

/** There is no status history, so the steps an ended job reached are told from what was recorded for them. */
function endedSteps(job: Job, interviews?: Interview[]): Step[] {
  const reached = STEPS.flatMap((step): Step[] => {
    const date = storedDate(step, job, interviews)
    return date ? [{ label: STATUS_LABELS[step], look: 'done', note: date }] : []
  })
  const look = job.appliedStatus === 'REJECTED' ? 'rejected' : 'withdrawn'
  return [...reached, { label: STATUS_LABELS[job.appliedStatus], look, note: '지원 종료' }]
}

function storedDate(step: (typeof STEPS)[number], job: Job, interviews?: Interview[]): string | undefined {
  switch (step) {
    case 'SAVED':
      return formatTimestamp(job.createdAt)
    case 'APPLIED':
      return job.appliedDate ? formatDate(job.appliedDate) : undefined
    case 'INTERVIEWING':
      return interviews?.[0] && formatDate(interviews[0].interviewAt.slice(0, 10))
    case 'OFFER':
      return undefined
  }
}

function deadlineNote(deadline: string, isExpired: boolean): Pick<Step, 'note' | 'isUrgent'> {
  if (isExpired) return { note: `${formatDate(deadline)} 마감됨` }
  const days = daysUntil(deadline)
  return { note: days === 0 ? '오늘 마감' : `D-${days} · ${formatDate(deadline)} 마감`, isUrgent: days <= 7 }
}

function statusBeforeEnding(job: Job, interviews: Interview[]): ApplicationStatus {
  if (interviews.length > 0) return 'INTERVIEWING'
  return job.appliedDate ? 'APPLIED' : 'SAVED'
}

const CHECK = 'M5 12.5l4.5 4.5L19 7.5'

const LOOKS: Record<Look, { circle: string; line: string; label: string; icon?: string }> = {
  done: { circle: 'border-primary bg-primary text-white', line: 'bg-primary', label: 'font-medium', icon: CHECK },
  current: {
    circle: 'border-brand bg-brand text-white ring-4 ring-[#dbeafe]',
    line: 'bg-primary',
    label: 'font-semibold text-brand',
  },
  upcoming: { circle: 'border-input text-muted-foreground', line: 'bg-border', label: 'font-medium text-muted-foreground' },
  offer: {
    circle: 'border-success bg-success text-white ring-4 ring-[#d0fae5]',
    line: 'bg-success',
    label: 'font-semibold text-success',
    icon: CHECK,
  },
  rejected: {
    circle: 'border-destructive bg-destructive text-white ring-4 ring-[#ffe2e2]',
    line: 'bg-destructive',
    label: 'font-semibold text-destructive',
    icon: 'M6 6l12 12M18 6L6 18',
  },
  withdrawn: {
    circle: 'border-muted-foreground bg-muted-foreground text-white ring-4 ring-[#ebebeb]',
    line: 'bg-muted-foreground',
    label: 'font-semibold',
    icon: 'M6 6l12 12M18 6L6 18',
  },
}

function StepItem({ step: { label, note, look, isUrgent }, number }: { step: Step; number: number }) {
  const { circle, line, label: labelClass, icon } = LOOKS[look]
  const isCurrent = look !== 'done' && look !== 'upcoming'

  return (
    <li
      aria-current={isCurrent ? 'step' : undefined}
      className={cn('flex items-center gap-3', number === 1 ? 'flex-none' : 'flex-[1_0_auto]')}
    >
      {number > 1 && <span aria-hidden="true" className={cn('h-0.5 min-w-5 flex-1 rounded-full', line)} />}
      <span
        aria-hidden="true"
        className={cn('flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium', circle)}
      >
        {icon && <Icon path={icon} strokeWidth="3" className="size-3.5" />}
        {look === 'current' && <span className="size-2 rounded-full bg-white" />}
        {look === 'upcoming' && number}
      </span>
      <span className="flex flex-col leading-[18px] whitespace-nowrap">
        <span className={labelClass}>{label}</span>
        <span className={cn('text-xs', isUrgent ? 'text-destructive' : 'text-muted-foreground')}>{note}</span>
      </span>
    </li>
  )
}
