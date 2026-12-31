import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'

import { DatePicker } from '@/components/DatePicker'
import { EditForm, FormRow, FormSection } from '@/components/EditForm'
import { Field, FieldError } from '@/components/Field'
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
import { deadlineReminder } from '@/features/reminders/reminders'
import { rememberShown } from '@/features/reminders/shownReminders'
import { formatDateWithWeekday, formatDayDistance, formatDeadlineTime, toApiDate } from '@/lib/date'
import { toOptions } from '@/lib/options'
import { unsavedKey } from '@/lib/unsavedInput'
import { useApiGet } from '@/lib/useApiGet'
import type { DraftOptions } from '@/lib/useDraft'
import { useEditForm } from '@/lib/useEditForm'

import { DuplicateUrlWarning } from './DuplicateUrlWarning'
import { EMPTY_JOB, formatAmount, toJobRequest, type JobFormValues } from './jobFormValues'
import { CURRENCY_LABELS, FIELD_LABELS, SOURCES, STATUS_LABELS, WORK_TYPE_LABELS } from './labels'
import { formatSalary } from './salary'
import { APPLICATION_STATUSES, type ApplicationStatus, type Job, type JobRequest } from './types'

const STATUS_DOTS: Record<ApplicationStatus, string> = {
  SAVED: 'bg-status-saved',
  APPLIED: 'bg-status-applied',
  INTERVIEWING: 'bg-brand',
  OFFER: 'bg-success',
  REJECTED: 'bg-[#e5484d]',
  WITHDRAWN: 'bg-[#8c8c8c]',
}

interface JobFormProps {
  /** The job being edited. Left out when adding one. */
  job?: Job
  initialValues: JobFormValues
  /** Saves the job. The form shows the message of an ApiError that this throws. */
  onSave: (request: JobRequest, draftId?: number) => Promise<Job>
  /** Only for adding a job. */
  draft?: DraftOptions
}

type CompanyChoice = Pick<CompanySummary, 'id' | 'companyName' | 'jobCount'>

export function JobForm({ job, initialValues, onSave, draft }: JobFormProps) {
  const navigate = useNavigate()
  const form = useEditForm({
    storageKey: unsavedKey('Job', job?.id),
    emptyValues: EMPTY_JOB,
    initialValues,
    fieldLabels: FIELD_LABELS,
    linkedFields: [['salaryCurrency', 'salaryMin', 'salaryMax']],
    draft,
    onSave: (values, draftId) => {
      // The company of a draft may have been deleted since. The list then shows no choice, so none is sent.
      const isMissing = companies.data && !allCompanies.some(({ id }) => String(id) === values.companyId)
      return onSave(toJobRequest(isMissing ? { ...values, companyId: '' } : values), draftId)
    },
  })
  const { values, errors, setValue } = form

  const companies = useApiGet<CompanySummary[]>('/api/companies')
  const [addedCompanies, setAddedCompanies] = useState<CompanyChoice[]>([])
  const loadedCompanies: CompanyChoice[] = companies.data ?? []
  const allCompanies = [
    ...loadedCompanies,
    ...addedCompanies.filter((added) => !loadedCompanies.some((company) => company.id === added.id)),
  ]
  const company = allCompanies.find(({ id }) => String(id) === values.companyId)

  const { field, control, pickerControl } = form.bind({
    companyId: company && describeOtherJobs(company, job),
    team: '면접 일정에 함께 표시됩니다.',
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
  })

  function selectStatus(status: ApplicationStatus) {
    setValue('appliedStatus', status)
    if (status === 'APPLIED' && !values.appliedDate) setValue('appliedDate', toApiDate(new Date()))
  }

  function amountControl(name: 'salaryMin' | 'salaryMax') {
    return {
      ...control(name),
      inputMode: 'numeric' as const,
      className: 'text-right tabular-nums',
      onChange: (event: ChangeEvent<HTMLInputElement>) => setValue(name, formatAmount(event.target.value)),
    }
  }

  return (
    <EditForm
      form={form}
      noun="공고"
      name={[company?.companyName, values.jobTitle.trim()].filter(Boolean).join(' ')}
      links={[{ to: '/jobs', label: '모든 공고' }, ...(job ? [{ to: `/jobs/${job.id}`, label: job.jobTitle }] : [])]}
      title={job ? '공고 수정' : '신규 공고'}
      isNew={!job}
      submitLabel={job ? '변경 저장' : '공고 저장'}
      cancelTo={job ? `/jobs/${job.id}` : '/jobs'}
      draftsTo="/jobs?drafts=true"
      // Replaces the form, so that going back does not open it again.
      onSaved={(saved) => {
        if (saved.appliedStatus === 'SAVED') {
          rememberShown(deadlineReminder({ ...saved, companyName: saved.company.companyName }, new Date()))
        }
        return navigate(`/jobs/${saved.id}`, { replace: true })
      }}
    >
      <FormSection title="직무" description="어떤 회사의 어떤 자리인가요?">
        <FormRow>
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
        </FormRow>
        <FormRow>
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
        </FormRow>
      </FormSection>

      <FormSection title="일정" description="지원 단계와 날짜">
        <div className="flex flex-col gap-2">
          <span id="appliedStatus-label" className="font-medium">
            상태
          </span>
          <div
            id="appliedStatus"
            role="group"
            tabIndex={-1}
            aria-labelledby="appliedStatus-label"
            className="flex flex-wrap gap-2"
          >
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
        <FormRow>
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
        </FormRow>
      </FormSection>

      <FormSection title="상세 정보" description="출처와 근무 조건">
        <FormRow>
          <Field {...field('source')} label="출처" className="flex-[1_1_200px]">
            <OptionSelect
              {...pickerControl('source')}
              // Sources used to be free text, so a saved one can be missing from the list.
              options={[...new Set([...SOURCES, form.savedValues.source].filter(Boolean))].map((source) => ({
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
        </FormRow>
        <FormRow>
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
        </FormRow>
      </FormSection>

      <FormSection title="내용" description="공고가 내려가도 남도록 전문을 저장하세요.">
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
      </FormSection>

    </EditForm>
  )
}

/** The job being edited is not one of the others. */
function describeOtherJobs(company: CompanyChoice, job?: Job): string {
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
