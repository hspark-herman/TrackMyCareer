import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useBlocker, useNavigate } from 'react-router'

import { Breadcrumb } from '@/components/Breadcrumb'
import { DatePicker } from '@/components/DatePicker'
import { Field, FieldError } from '@/components/Field'
import { Icon, RETRY_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { MarkdownEditor } from '@/components/MarkdownEditor'
import { OptionSelect } from '@/components/OptionSelect'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import { AddCompanyDialog } from '@/features/companies/AddCompanyDialog'
import type { CompanySummary } from '@/features/companies/types'
import { ApiError } from '@/lib/api'
import { formatDateWithWeekday, formatDayDistance, formatDeadlineTime, toApiDate } from '@/lib/date'
import { useApiGet } from '@/lib/useApiGet'
import { cn } from '@/lib/utils'

import { DuplicateUrlWarning } from './DuplicateUrlWarning'
import { ErrorSummary, KeptStatus, SaveFailure, UnsavedNotice } from './JobFormNotices'
import { formatAmount, toJobRequest, type JobFormValues } from './jobFormValues'
import { CURRENCY_LABELS, FIELD_LABELS, SOURCES, STATUS_LABELS, WORK_TYPE_LABELS } from './labels'
import { LeaveDialog } from './LeaveDialog'
import { formatSalary } from './salary'
import { APPLICATION_STATUSES, type ApplicationStatus, type Job, type JobRequest } from './types'
import { forgetUnsavedJob, keepUnsavedJob, readUnsavedJob } from './unsavedJob'

type FieldName = keyof JobFormValues
type Texts = Partial<Record<FieldName, string>>

const FIELD_NAMES = Object.keys(FIELD_LABELS) as FieldName[]

/** The server checks these together, so a change to one can correct the others. */
const SALARY_FIELDS: FieldName[] = ['salaryCurrency', 'salaryMin', 'salaryMax']

/** A row that reaches the edges of the window, unlike the page around it. */
const FULL_WIDTH_ROW =
  'relative py-3 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-t'

const STATUS_DOTS: Record<ApplicationStatus, string> = {
  SAVED: 'bg-status-saved',
  APPLIED: 'bg-status-applied',
  INTERVIEWING: 'bg-brand',
  OFFER: 'bg-success',
  REJECTED: 'bg-[#e5484d]',
  WITHDRAWN: 'bg-[#8c8c8c]',
}

function isDifferent(values: JobFormValues, others: JobFormValues): boolean {
  return (Object.keys(values) as FieldName[]).some((name) => values[name] !== others[name])
}

interface JobFormProps {
  /** The job being edited. Left out when adding one. */
  job?: Job
  initialValues: JobFormValues
  /** Saves the job. The form shows the message of an ApiError that this throws. */
  onSave: (request: JobRequest) => Promise<Job>
}

export function JobForm({ job, initialValues, onSave }: JobFormProps) {
  const navigate = useNavigate()
  const [savedValues] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<Texts>({})
  const [failure, setFailure] = useState<ApiError>()
  const [isSaving, setIsSaving] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  /** What an earlier visit could not save, until it is continued or thrown away. */
  const [unsaved, setUnsaved] = useState(() => {
    const found = readUnsavedJob(job?.id)
    // The changes may have been taken back before leaving.
    return found && isDifferent(found.values, initialValues) ? found : null
  })
  /** Set after saving failed. From then on, every change is kept in the browser. */
  const [isKeeping, setIsKeeping] = useState(false)
  const [keptAt, setKeptAt] = useState<string | null>(null)
  // Before the browser paints, so that SaveFailure never says that nothing is kept when it is.
  useLayoutEffect(() => {
    if (isKeeping) setKeptAt(keepUnsavedJob(values, job?.id))
  }, [isKeeping, values, job?.id])

  /** Leaves the input of an earlier visit alone, unless it was continued here. */
  function stopKeeping() {
    if (isKeeping) forgetUnsavedJob(job?.id)
  }

  const isChanged = isDifferent(values, savedValues)
  /** Set once the job is saved, when nothing can be lost anymore. */
  const isDone = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isChanged && !isDone.current && currentLocation.pathname !== nextLocation.pathname,
  )

  // Closing the tab or reloading does not go through the router. The browser asks with its own words.
  useEffect(() => {
    if (!isChanged) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isDone.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isChanged])

  const companies = useApiGet<CompanySummary[]>('/api/companies')
  const [addedCompanies, setAddedCompanies] = useState<CompanySummary[]>([])
  const loadedCompanies = companies.data ?? []
  const allCompanies = [
    ...loadedCompanies,
    ...addedCompanies.filter((added) => !loadedCompanies.some((company) => company.id === added.id)),
  ]
  const company = allCompanies.find(({ id }) => String(id) === values.companyId)

  const focusFirstError = () => {
    const control = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    control?.focus()
    return control !== null && control !== undefined
  }

  // Runs after a failed save, because `errors` also changes when an error is cleared by typing.
  const [failedSaves, setFailedSaves] = useState(0)
  useEffect(() => {
    if (failedSaves > 0) focusFirstError()
  }, [failedSaves])

  const hints: Texts = {
    companyId: company && describeOtherJobs(company, job),
    appliedDate: values.appliedDate
      ? describeDay(values.appliedDate)
      : values.appliedStatus === 'SAVED'
        ? '지원한 뒤에 입력하세요.'
        : undefined,
    deadline: values.deadline
      ? describeDay(values.deadline, values.deadlineTime)
      : '시간을 모르면 23:59로 두세요.',
    salaryMin:
      errors.salaryCurrency || errors.salaryMax ? undefined : describeSalary(values, job?.salaryRange ?? null),
  }

  function setValue(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    const corrected = SALARY_FIELDS.includes(name) ? SALARY_FIELDS : [name]
    setErrors((current) => ({ ...current, ...Object.fromEntries(corrected.map((field) => [field, undefined])) }))
  }

  function selectStatus(status: ApplicationStatus) {
    setValue('appliedStatus', status)
    if (status === 'APPLIED' && !values.appliedDate) setValue('appliedDate', toApiDate(new Date()))
  }

  /** The props of the Field around a control. */
  function field(name: FieldName) {
    return { id: name, error: errors[name], hint: hints[name] }
  }

  /** The props every control shares. */
  function shared(name: FieldName) {
    return {
      id: name,
      value: values[name],
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : hints[name] ? `${name}-hint` : undefined,
    }
  }

  function control(name: FieldName) {
    return {
      ...shared(name),
      name,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(name, event.target.value),
    }
  }

  function amountControl(name: 'salaryMin' | 'salaryMax') {
    return {
      ...control(name),
      inputMode: 'numeric' as const,
      className: 'text-right tabular-nums',
      onChange: (event: ChangeEvent<HTMLInputElement>) => setValue(name, formatAmount(event.target.value)),
    }
  }

  /** For the controls that are not native. */
  function pickerControl(name: FieldName) {
    return { ...shared(name), onValueChange: (value: string) => setValue(name, value) }
  }

  /** Returns the saved job, or nothing when saving failed and the form shows why. */
  async function save(): Promise<Job | undefined> {
    if (isSaving) return
    setIsSaving(true)
    setErrors({})
    setFailure(undefined)
    try {
      const saved = await onSave(toJobRequest(values))
      isDone.current = true
      stopKeeping()
      return saved
    } catch (error) {
      setIsSaving(false)
      if (!(error instanceof ApiError)) throw error
      setErrors(error.errors)
      if (!FIELD_NAMES.some((name) => error.errors[name])) {
        // The input was not the reason, so it is worth keeping.
        setFailure(error)
        setUnsaved(null)
        setIsKeeping(true)
      }
      setFailedSaves((count) => count + 1)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const saved = await save()
    // Replaces the form, so that going back does not open it again.
    if (saved) await navigate(`/jobs/${saved.id}`, { replace: true })
  }

  async function saveAndLeave() {
    if (await save()) blocker.proceed?.()
    else blocker.reset?.()
  }

  const title = job ? '공고 수정' : '신규 공고'
  const cancelTo = job ? `/jobs/${job.id}` : '/jobs'

  return (
    <form
      ref={form}
      noValidate
      onSubmit={handleSubmit}
      // Keeps a control that gets the focus from ending up behind the save bar.
      className="flex flex-col gap-4 [&_:is(input,textarea,button)]:scroll-mb-32"
    >
      <header className="flex flex-col gap-2">
        <Breadcrumb
          links={[
            { to: '/jobs', label: '모든 공고' },
            ...(job ? [{ to: `/jobs/${job.id}`, label: job.jobTitle }] : []),
          ]}
          current={title}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="text-[13px] text-muted-foreground">
            <span aria-hidden="true" className="text-destructive">
              *
            </span>{' '}
            표시는 필수 항목입니다
          </p>
        </div>
      </header>

      {unsaved && (
        <UnsavedNotice
          unsaved={unsaved}
          onContinue={() => {
            setValues(unsaved.values)
            setErrors({})
            setIsKeeping(true)
            setUnsaved(null)
          }}
          onDiscard={() => {
            forgetUnsavedJob(job?.id)
            setUnsaved(null)
          }}
        />
      )}
      <ErrorSummary
        fields={FIELD_NAMES.filter((name) => errors[name]).map((name) => ({ id: name, label: FIELD_LABELS[name]! }))}
      />

      <Section title="직무" description="어떤 회사의 어떤 자리인가요?">
        <Row>
          <Field {...field('jobTitle')} label="공고 제목" required className="flex-[1_1_240px]">
            <Input {...control('jobTitle')} maxLength={255} placeholder="백엔드 개발자" aria-required="true" />
          </Field>
          <Field
            {...field('companyId')}
            label="회사"
            required
            className="flex-[1_1_240px]"
            action={
              <AddCompanyDialog
                companies={allCompanies}
                onOutdated={companies.retry}
                onAdded={(added) => {
                  setAddedCompanies((current) => [...current, { ...added, jobCount: 0 }])
                  setValue('companyId', String(added.id))
                }}
              />
            }
          >
            <div className="relative">
              {company && (
                <JobAvatar
                  id={company.id}
                  title={company.companyName}
                  className="pointer-events-none absolute top-1.5 left-1.5 size-6 rounded-sm text-xs"
                />
              )}
              <OptionSelect
                {...pickerControl('companyId')}
                aria-required="true"
                className={company && 'pl-[38px]'}
                options={allCompanies.map(({ id, companyName }) => ({ value: String(id), label: companyName }))}
                placeholder={companies.isLoading ? '불러오는 중' : '회사 선택'}
                emptyMessage={companies.isLoading ? '불러오는 중' : '등록한 회사가 없습니다.'}
              />
            </div>
            {companies.error && (
              <Alert>
                회사 목록을 불러오지 못했습니다.{' '}
                <Button
                  type="button"
                  variant="link"
                  size="link"
                  onClick={companies.retry}
                  className="text-destructive underline"
                >
                  다시 시도
                </Button>
              </Alert>
            )}
          </Field>
        </Row>
        <Row>
          <Field {...field('team')} label="담당 업무" optional className="flex-[1_1_240px]">
            <Input {...control('team')} maxLength={255} placeholder="결제·정산, 플랫폼 등" />
          </Field>
          <Field
            {...field('jobUrl')}
            label="공고 URL"
            optional
            className="flex-[1_1_240px]"
            footer={<DuplicateUrlWarning url={values.jobUrl} ignoreJobId={job?.id} />}
          >
            <Input {...control('jobUrl')} type="url" placeholder="https://" />
          </Field>
        </Row>
      </Section>

      <Section title="일정" description="지원 단계와 날짜">
        <div className="flex flex-col gap-2">
          <span id="appliedStatus-label" className="font-medium">
            상태
          </span>
          <div
            id="appliedStatus"
            role="group"
            tabIndex={-1}
            aria-labelledby="appliedStatus-label"
            className="flex flex-wrap gap-2">
            {APPLICATION_STATUSES.filter((status) => job || status !== 'WITHDRAWN').map((status) => (
              <Toggle
                key={status}
                variant="button"
                pressed={status === values.appliedStatus}
                // Pressing the selected one again keeps it selected.
                onPressedChange={() => selectStatus(status)}
              >
                <span aria-hidden="true" className={`size-2 rounded-full ${STATUS_DOTS[status]}`} />
                {STATUS_LABELS[status]}
              </Toggle>
            ))}
          </div>
          <FieldError id="appliedStatus" error={errors.appliedStatus} />
        </div>
        <Row>
          <Field {...field('appliedDate')} label="지원일" className="flex-[1_1_240px]">
            <DatePicker {...pickerControl('appliedDate')} isClearable />
          </Field>
          <Field {...field('deadline')} label="마감일" optional className="flex-[1_1_240px]">
            <div className="flex gap-2">
              <DatePicker {...pickerControl('deadline')} isClearable />
              <Input
                {...control('deadlineTime')}
                type="time"
                aria-label="마감 시간"
                disabled={!values.deadline}
                className="w-[130px] shrink-0"
              />
            </div>
          </Field>
        </Row>
      </Section>

      <Section title="상세 정보" description="출처와 근무 조건">
        <Row>
          <Field {...field('source')} label="출처" className="flex-[1_1_200px]">
            <OptionSelect
              {...pickerControl('source')}
              // Sources used to be free text, so a saved one can be missing from the list.
              options={[...new Set([...SOURCES, savedValues.source].filter(Boolean))].map((source) => ({
                value: source,
                label: source,
              }))}
              placeholder="선택 안 함"
              isClearable
            />
          </Field>
          <Field
            {...field('salaryMin')}
            label="연봉"
            optional
            className="flex-[2_1_420px]"
            footer={
              <>
                <FieldError id="salaryMax" error={errors.salaryMax} />
                <FieldError id="salaryCurrency" error={errors.salaryCurrency} />
              </>
            }
          >
            <div role="group" aria-label="연봉" className="flex flex-wrap items-center gap-2">
              <OptionSelect
                {...pickerControl('salaryCurrency')}
                aria-label="통화 단위"
                className="w-[104px]"
                options={toOptions(CURRENCY_LABELS)}
                placeholder="통화 선택"
              />
              <div className="min-w-0 flex-[1_1_120px]">
                <Input {...amountControl('salaryMin')} aria-label="연봉 최소" placeholder="최소" />
              </div>
              <span aria-hidden="true" className="text-muted-foreground">
                ~
              </span>
              <div className="min-w-0 flex-[1_1_120px]">
                <Input {...amountControl('salaryMax')} aria-label="연봉 최대" placeholder="최대" />
              </div>
              <span className="text-muted-foreground">/ 년</span>
            </div>
          </Field>
        </Row>
        <Row>
          <Field {...field('location')} label="근무지" optional className="flex-[1_1_180px]">
            <Input {...control('location')} maxLength={255} placeholder="서울 성수" />
          </Field>
          <Field {...field('workType')} label="근무 형태" optional className="flex-[1_1_180px]">
            <OptionSelect
              {...pickerControl('workType')}
              options={toOptions(WORK_TYPE_LABELS)}
              placeholder="선택 안 함"
              isClearable
            />
          </Field>
          <Field {...field('resumeVersion')} label="이력서 버전" optional className="flex-[1_1_180px]">
            <Input {...control('resumeVersion')} maxLength={255} placeholder="보낸 이력서 이름" />
          </Field>
        </Row>
      </Section>

      <Section title="내용" description="공고가 내려가도 남도록 전문을 저장하세요.">
        <Field {...field('jobDescription')} label="공고 내용">
          <MarkdownEditor
            {...pickerControl('jobDescription')}
            rows={14}
            placeholder="공고 전문을 붙여 넣으세요. 마감 후에는 원본이 사라질 수 있습니다."
          />
        </Field>
        <Field {...field('coverLetter')} label="자기소개서">
          <Textarea {...control('coverLetter')} rows={7} placeholder="제출한 자기소개서를 붙여 넣으세요." />
          <span className="self-end text-xs text-muted-foreground tabular-nums">
            {values.coverLetter.length.toLocaleString('en-US')}자
          </span>
        </Field>
      </Section>

      <div className="sticky bottom-0 z-20 -mb-10">
        {failure && (
          <div className={cn(FULL_WIDTH_ROW, 'before:border-[#ffc9c9] before:bg-[#fef2f2]')}>
            <SaveFailure error={failure} isKept={keptAt !== null} />
          </div>
        )}
        <div
          className={cn(
            FULL_WIDTH_ROW,
            'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 before:bg-background',
            failure ? 'before:border-[#ffc9c9]' : 'before:border-border',
          )}
        >
          <p role="status" className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
            {keptAt ? (
              <KeptStatus keptAt={keptAt} />
            ) : isChanged ? (
              '저장하지 않은 변경이 있습니다'
            ) : (
              job && (
                <>
                  <Icon path="M5 12.5l4.5 4.5L19 7.5" className="size-3.5" strokeWidth="2.5" />
                  모든 변경이 저장되어 있습니다
                </>
              )
            )}
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to={cancelTo}>취소</Link>
            </Button>
            <Button type="submit" disabled={isSaving}>
              {failure && <Icon path={RETRY_ICON} />}
              {failure ? '다시 저장' : job ? '변경 저장' : '공고 저장'}
            </Button>
          </div>
        </div>
      </div>

      <LeaveDialog
        isOpen={blocker.state === 'blocked'}
        jobName={[company?.companyName, values.jobTitle.trim()].filter(Boolean).join(' ')}
        isSaving={isSaving}
        onStay={() => blocker.reset?.()}
        onDiscard={() => {
          stopKeeping()
          blocker.proceed?.()
        }}
        onSave={saveAndLeave}
        onClosed={(event) => {
          if (focusFirstError()) event.preventDefault()
        }}
      />
    </form>
  )
}

/** The job being edited is not one of the others. */
function describeOtherJobs(company: CompanySummary, job?: Job): string {
  const others = company.jobCount - (job?.company.id === company.id ? 1 : 0)
  return others > 0 ? `이 회사의 다른 공고 ${others}건을 관리 중` : '이 회사의 첫 공고'
}

/** 1월 8일 (금) 18:00 · 9일 뒤 */
function describeDay(date: string, time = ''): string {
  const shownTime = time && formatDeadlineTime(`${date}T${time}`)
  return `${formatDateWithWeekday(date)}${shownTime} · ${formatDayDistance(date)}`
}

function describeSalary(values: JobFormValues, salaryRange: string | null): string {
  const { salaryCurrency, salaryMin, salaryMax } = toJobRequest(values)
  if (salaryCurrency) return `연 ${formatSalary({ salaryCurrency, salaryMin, salaryMax, salaryRange: null })}`
  return salaryRange
    ? `이전에 입력한 연봉: ${salaryRange}. 금액을 입력하면 이 내용 대신 표시됩니다.`
    : '공고에 없으면 비워 두세요.'
}

function toOptions(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-wrap gap-x-8 gap-y-5 rounded-xl border bg-card p-6 shadow-xs">
      <div className="flex flex-[1_1_160px] flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 flex-[5_1_420px] flex-col gap-5">{children}</div>
    </section>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-5">{children}</div>
}
