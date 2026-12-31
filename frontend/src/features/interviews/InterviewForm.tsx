import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'

import { DatePicker } from '@/components/DatePicker'
import { EditForm, FormRow, FormSection } from '@/components/EditForm'
import { Field, FieldError } from '@/components/Field'
import { Icon, PLUS_ICON } from '@/components/Icon'
import { JobAvatar } from '@/components/JobAvatar'
import { OptionSelect } from '@/components/OptionSelect'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import type { Job } from '@/features/jobs/types'
import { ReminderChoices } from '@/features/reminders/ReminderChoices'
import { interviewReminder } from '@/features/reminders/reminders'
import { rememberShown } from '@/features/reminders/shownReminders'
import { apiPost, apiPut } from '@/lib/api'
import { parseDateTime } from '@/lib/date'
import { fillIn } from '@/lib/formValues'
import { unsavedKey } from '@/lib/unsavedInput'
import { useApiGet } from '@/lib/useApiGet'
import type { DraftOptions } from '@/lib/useDraft'
import { useEditForm } from '@/lib/useEditForm'
import { useNow } from '@/lib/useNow'
import { useSettings } from '@/lib/useSettings'

import { InterviewerInput } from './InterviewerInput'
import {
  EMPTY_INTERVIEW,
  toEnteredAt,
  toFieldErrors,
  toFormValues,
  toInterviewRequest,
  type InterviewFormValues,
} from './interviewFormValues'
import { DURATIONS, FIELD_LABELS, FORMATS, RESULT_LABELS, TYPE_LABELS } from './labels'
import { ScheduleStatus } from './ScheduleStatus'
import { LOCAL_ZONE, timeZoneOptions } from './timeZones'
import type { Interview, InterviewFormat, InterviewOverlaps, InterviewResult, InterviewType, JobOption } from './types'

const STAGES = ['1/4', '2/4', '3/4', '4/4']

const RESULTS: { value: InterviewResult | ''; label: string; dot: string }[] = [
  { value: '', label: '대기', dot: 'bg-[#d08700]' },
  { value: 'PASSED', label: RESULT_LABELS.PASSED, dot: 'bg-success' },
  { value: 'FAILED', label: RESULT_LABELS.FAILED, dot: 'bg-destructive' },
]

const SEGMENTS = 'flex max-w-full gap-0.5 self-start rounded-[9px] bg-muted p-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface InterviewFormProps {
  /** The job that the form was opened from, or that the interview belongs to. */
  job?: Job
  /** The interview being edited. Left out when adding one. */
  interview?: Interview
  /** Only for adding an interview. */
  draft?: DraftOptions
}

export function InterviewForm({ job, interview, draft }: InterviewFormProps) {
  const navigate = useNavigate()
  const now = useNow()
  const { settings } = useSettings()

  const form = useEditForm({
    storageKey: unsavedKey('Interview', interview?.id),
    emptyValues: EMPTY_INTERVIEW,
    initialValues: interview
      ? toFormValues(interview)
      : draft?.saved
        ? fillIn(EMPTY_INTERVIEW, draft.saved.content)
        : {
            ...EMPTY_INTERVIEW,
            jobId: job ? String(job.id) : '',
            timeZone: settings.timeZone,
            durationMinutes: String(settings.interviewMinutes),
            reminders: settings.reminders,
          },
    fieldLabels: FIELD_LABELS,
    linkedFields: [['date', 'time']],
    toFieldErrors,
    draft,
    onSave: (values, draftId) => {
      // The job of a draft may have been deleted or archived since. The list then shows no choice, so none is sent.
      const isMissing = options.data && !jobs.some(({ id }) => String(id) === values.jobId)
      const request = toInterviewRequest(isMissing ? { ...values, jobId: '' } : values)
      if (interview) return apiPut<Interview>(`/api/interviews/${interview.id}`, request)
      return apiPost<Interview>(draftId === undefined ? '/api/interviews' : `/api/interviews?draftId=${draftId}`, request)
    },
  })
  const { values, savedValues, errors, setValue } = form
  const { field, control, pickerControl } = form.bind({
    interviewers: 'LinkedIn 프로필 주소를 붙여 넣고 Enter를 누르면 이름을 채웁니다.',
  })

  const options = useApiGet<JobOption[]>('/api/jobs/options')
  const jobs = withJob(options.data ?? [], job)
  const selectedJob = jobs.find(({ id }) => String(id) === values.jobId)

  const enteredAt = toEnteredAt(values)
  const schedule = useApiGet<InterviewOverlaps>(enteredAt && overlapsPath(enteredAt, values, interview?.id))
  const checked = schedule.isLoading ? undefined : schedule.data
  const localAt = enteredAt && values.timeZone === LOCAL_ZONE ? enteredAt : checked?.interviewAt
  const isPast = localAt !== undefined && parseDateTime(localAt) < now

  const format = values.format ? FORMATS[values.format] : undefined
  const jobPath = job ? `/jobs/${job.id}?tab=interviews` : undefined

  return (
    <EditForm
      form={form}
      noun="면접 일정"
      name={selectedJob?.companyName ?? ''}
      links={job ? [{ to: '/jobs', label: '모든 공고' }, { to: jobPath!, label: job.jobTitle }] : [{ to: '/interviews', label: '면접' }]}
      title={interview ? '면접 수정' : job ? '면접 추가' : '면접 일정 추가'}
      description={
        isPast
          ? '결과와 후기를 남겨 두면 다음 면접을 준비할 때 도움이 됩니다.'
          : '다가올 면접을 기록해 미리 준비하고, 결과를 남겨 지원 현황을 정확하게 관리하세요.'
      }
      isNew={!interview}
      submitLabel={interview ? '변경 저장' : '면접 일정 저장'}
      cancelTo={jobPath ?? '/interviews'}
      onSaved={(saved) => {
        rememberShown(interviewReminder(saved, new Date()))
        const isOver = parseDateTime(saved.interviewAt) < new Date()
        const listPath = isOver ? '/interviews?filter=past' : '/interviews'
        return navigate(job ? `/jobs/${saved.jobId}?tab=interviews` : listPath, { replace: true })
      }}
    >
      {isPast && (
        <FormSection title="결과" description="결과를 받으면 고쳐 주세요.">
          <div className="flex flex-wrap items-start gap-5">
            <ToggleGroup id="result" label="면접 결과" error={errors.result} className={SEGMENTS}>
              {RESULTS.map(({ value, label, dot }) => (
                <Toggle
                  key={label}
                  variant="segment"
                  className="gap-2 px-4"
                  pressed={value === values.result}
                  onPressedChange={() => setValue('result', value)}
                >
                  <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
                  {label}
                </Toggle>
              ))}
            </ToggleGroup>
            {values.result && (
              <Field {...field('resultDate')} label="결과 받은 날" optional className="flex-[0_1_200px]">
                <DatePicker {...pickerControl('resultDate')} isClearable />
              </Field>
            )}
          </div>
          <ResultNote
            values={values}
            job={selectedJob}
            // The form for a new interview is this one.
            nextPath={interview && `/interviews/new?jobId=${values.jobId}`}
            onRejectJobChange={(rejectJob) => setValue('rejectJob', rejectJob)}
          />
          <Field {...field('review')} label="면접 후기" optional>
            <Textarea
              {...control('review')}
              rows={5}
              placeholder="받은 질문, 잘한 점, 다음에 보완할 점을 적어 두세요."
            />
          </Field>
        </FormSection>
      )}

      <FormSection title="전형" description="어떤 공고의 몇 번째 면접인가요?">
        <Field {...field('jobId')} label="공고" required>
          <div className="relative">
            {selectedJob && (
              <JobAvatar
                id={selectedJob.id}
                title={selectedJob.jobTitle}
                className="pointer-events-none absolute top-1.5 left-1.5 size-6 rounded-sm text-xs"
              />
            )}
            <OptionSelect
              {...pickerControl('jobId')}
              aria-required="true"
              className={selectedJob && 'pl-[38px]'}
              options={jobs.map(({ id, companyName, jobTitle }) => ({
                value: String(id),
                label: `${companyName} · ${jobTitle}`,
              }))}
              placeholder={options.isLoading ? '불러오는 중' : '공고 선택'}
              emptyMessage={options.isLoading ? '불러오는 중' : '등록한 공고가 없습니다.'}
            />
          </div>
          {options.error && (
            <Alert>
              공고 목록을 불러오지 못했습니다.{' '}
              <Button
                type="button"
                variant="link"
                size="link"
                onClick={options.retry}
                className="text-destructive underline"
              >
                다시 시도
              </Button>
            </Alert>
          )}
        </Field>
        <ToggleGroup id="type" label="유형" required error={errors.type} className="flex flex-wrap gap-2 rounded-md outline-none">
          {(Object.keys(TYPE_LABELS) as InterviewType[]).map((type) => (
            <Toggle
              key={type}
              variant="button"
              pressed={type === values.type}
              // Pressing the selected one again keeps it selected.
              onPressedChange={() => setValue('type', type)}
            >
              {TYPE_LABELS[type]}
            </Toggle>
          ))}
        </ToggleGroup>
        <FormRow>
          <Field {...field('title')} label="제목" required className="flex-[2_1_320px]">
            <Input {...control('title')} maxLength={255} placeholder="예: 기술 면접 2차 - 시스템 설계" aria-required="true" />
          </Field>
          <Field {...field('stage')} label="단계" optional className="flex-[1_1_180px]">
            <OptionSelect
              {...pickerControl('stage')}
              options={withSaved(STAGES, savedValues.stage).map((stage) => ({ value: stage, label: describeStage(stage) }))}
              placeholder="단계 선택"
              isClearable
            />
          </Field>
        </FormRow>
      </FormSection>

      <FormSection title="일시" description="날짜와 시간, 걸리는 시간">
        <FormRow>
          <Field {...field('date')} label="날짜" required className="flex-[2_1_170px]">
            <DatePicker {...pickerControl('date')} />
          </Field>
          <Field {...field('time')} label="시작 시간" required className="flex-[2_1_130px]">
            <Input {...control('time')} type="time" aria-required="true" />
          </Field>
          <Field {...field('durationMinutes')} label="소요 시간" required className="flex-[1_1_110px]">
            <OptionSelect
              {...pickerControl('durationMinutes')}
              options={withSaved(DURATIONS, savedValues.durationMinutes)
                .sort((a, b) => Number(a) - Number(b))
                .map((minutes) => ({ value: minutes, label: `${minutes}분` }))}
              placeholder="시간 선택"
            />
          </Field>
          <Field {...field('timeZone')} label="시간대" className="flex-[2_1_190px]">
            <OptionSelect
              {...pickerControl('timeZone')}
              options={timeZoneOptions(values.date, values.timeZone)}
              placeholder="시간대 선택"
            />
          </Field>
        </FormRow>
        <ScheduleStatus
          isComplete={enteredAt !== null}
          localAt={localAt}
          timeZone={values.timeZone}
          durationMinutes={Number(values.durationMinutes)}
          overlaps={isPast ? undefined : checked?.overlaps}
        />
      </FormSection>

      <FormSection title="진행 방식" description="어디에서 만나나요?">
        <ToggleGroup id="format" label="진행 방식" isLabelHidden error={errors.format} className={SEGMENTS}>
          {(Object.keys(FORMATS) as InterviewFormat[]).map((value) => (
            <Toggle
              key={value}
              variant="segment"
              className="gap-2 px-4"
              pressed={value === values.format}
              onPressedChange={() => setValue('format', value)}
            >
              <Icon path={FORMATS[value].icon} className="size-[15px]" />
              {FORMATS[value].label}
            </Toggle>
          ))}
        </ToggleGroup>
        <Field {...field('place')} label={format?.placeLabel ?? '장소'} optional>
          <Input {...control('place')} placeholder={format?.placeholder ?? '회의 링크, 전화번호, 또는 주소'} />
        </Field>
      </FormSection>

      <FormSection title="참석자" description="누구와 이야기하나요?">
        <Field {...field('interviewers')} label="면접관" optional>
          <InterviewerInput
            id="interviewers"
            value={values.interviewers}
            onValueChange={(interviewers) => setValue('interviewers', interviewers)}
            isInvalid={Boolean(errors.interviewers)}
          />
        </Field>
      </FormSection>

      <FormSection title="준비" description={isPast ? '면접 전에 적은 메모' : '면접 전에 볼 메모'}>
        <Field {...field('prepNote')} label="준비 메모" optional>
          <Textarea {...control('prepNote')} rows={8} placeholder="예상 질문, 복습할 내용, 물어볼 것을 적어 두세요." />
          <span className="self-end text-xs text-muted-foreground tabular-nums">
            {values.prepNote.length.toLocaleString('en-US')}자
          </span>
        </Field>
        {!isPast && (
          <fieldset>
            <legend className="mb-2.5 font-medium">미리 알림</legend>
            <ReminderChoices value={values.reminders} onChange={(reminders) => setValue('reminders', reminders)} />
          </fieldset>
        )}
      </FormSection>
    </EditForm>
  )
}

interface ToggleGroupProps {
  id: string
  label: string
  isLabelHidden?: boolean
  required?: boolean
  error?: string
  className: string
  children: ReactNode
}

/** A Field for a choice between buttons, which has no control that a label could belong to. */
function ToggleGroup({ id, label, isLabelHidden, required, error, className, children }: ToggleGroupProps) {
  return (
    <div className="flex max-w-full flex-col gap-2">
      <span id={`${id}-label`} className={isLabelHidden ? 'sr-only' : 'min-h-[21px] font-medium'}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {' '}
            *
          </span>
        )}
      </span>
      <div
        id={id}
        role="group"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        data-invalid={error ? true : undefined}
        className={className}
      >
        {children}
      </div>
      <FieldError id={id} error={error} />
    </div>
  )
}

interface ResultNoteProps {
  values: InterviewFormValues
  job?: JobOption
  nextPath?: string
  onRejectJobChange: (rejectJob: boolean) => void
}

/** What a result leads to. */
function ResultNote({ values, job, nextPath, onRejectJobChange }: ResultNoteProps) {
  if (!values.result) {
    return (
      <p className="text-[13px] leading-5 text-muted-foreground">
        아직 결과를 받지 못한 면접입니다. 지난 면접은 처음에 모두 대기로 표시됩니다.
      </p>
    )
  }
  if (values.result === 'PASSED') {
    if (!nextPath) return null
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md bg-muted py-2 pr-2 pl-3">
        <span>다음 면접이 잡혔다면 이어서 기록하세요.</span>
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to={nextPath}>
            <Icon path={PLUS_ICON} className="size-3.5" />
            다음 면접 추가
          </Link>
        </Button>
      </div>
    )
  }
  if (!job || job.appliedStatus === 'REJECTED' || job.appliedStatus === 'WITHDRAWN') return null
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md bg-muted px-3 py-3.5">
      <Checkbox checked={values.rejectJob} onCheckedChange={(checked) => onRejectJobChange(checked === true)} />
      공고 상태도 불합격으로 바꾸기
    </label>
  )
}

/** The job of the form can be archived, and then it is not one of the options. */
function withJob(options: JobOption[], job?: Job): JobOption[] {
  if (!job || options.some(({ id }) => id === job.id)) return options
  const { id, jobTitle, company, appliedStatus } = job
  return [{ id, jobTitle, companyName: company.companyName, appliedStatus }, ...options]
}

/** The API allows other values than the form offers, so keep a saved one. */
function withSaved(choices: string[], saved: string): string[] {
  return [...new Set([...choices, saved].filter(Boolean))]
}

function describeStage(stage: string): string {
  const [current, total] = stage.split('/')
  return `${total}단계 중 ${current}단계`
}

function overlapsPath(enteredAt: string, { timeZone, durationMinutes }: InterviewFormValues, excludeId?: number) {
  const query = new URLSearchParams({ enteredAt, timeZone, durationMinutes })
  if (excludeId) query.set('excludeId', String(excludeId))
  return `/api/interviews/overlaps?${query}`
}
