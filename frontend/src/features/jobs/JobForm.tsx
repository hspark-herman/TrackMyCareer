import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'

import { DatePicker } from '@/components/DatePicker'
import { Field } from '@/components/Field'
import { OptionSelect } from '@/components/OptionSelect'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { AddCompanyDialog } from '@/features/companies/AddCompanyDialog'
import type { Company } from '@/features/companies/types'
import { ApiError } from '@/lib/api'
import { useApiGet } from '@/lib/useApiGet'

import { DuplicateUrlWarning } from './DuplicateUrlWarning'
import { formatAmount, toJobRequest, type JobFormValues } from './jobFormValues'
import { CURRENCY_LABELS, STATUS_LABELS, WORK_TYPE_LABELS } from './labels'
import type { JobRequest } from './types'

type Errors = Partial<Record<keyof JobFormValues, string>>

interface JobFormProps {
  title: string
  initialValues: JobFormValues
  /** The job being edited, whose own URL is not a duplicate. */
  jobId?: number
  /** What was saved as the salary before it was split into amounts. */
  salaryText?: string | null
  cancelTo: string
  /** Saves the job. The form shows the message of an ApiError that this throws. */
  onSave: (request: JobRequest) => Promise<void>
}

export function JobForm({ title, initialValues, jobId, salaryText, cancelTo, onSave }: JobFormProps) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  const companies = useApiGet<Company[]>('/api/companies')
  const [addedCompanies, setAddedCompanies] = useState<Company[]>([])
  const loadedCompanies = companies.data ?? []
  const allCompanies = [
    ...loadedCompanies,
    ...addedCompanies.filter((added) => !loadedCompanies.some((company) => company.id === added.id)),
  ]

  // Runs after a failed save, because `errors` also changes when an error is cleared by typing.
  const [failedSaves, setFailedSaves] = useState(0)
  useEffect(() => {
    if (failedSaves > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [failedSaves])

  function setValue(name: keyof JobFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  /** The props every control shares. */
  function shared(name: keyof JobFormValues) {
    return {
      id: name,
      value: values[name],
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    }
  }

  function control(name: keyof JobFormValues) {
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
      onChange: (event: ChangeEvent<HTMLInputElement>) => setValue(name, formatAmount(event.target.value)),
    }
  }

  /** For OptionSelect and DatePicker. */
  function pickerControl(name: keyof JobFormValues) {
    return { ...shared(name), onValueChange: (value: string) => setValue(name, value) }
  }

  function fail(nextErrors: Errors, message?: string) {
    setErrors(nextErrors)
    setFormError(message)
    setFailedSaves((count) => count + 1)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving) return

    setIsSaving(true)
    setErrors({})
    setFormError(undefined)
    try {
      await onSave(toJobRequest(values))
    } catch (error) {
      setIsSaving(false)
      if (!(error instanceof ApiError)) throw error
      const hasFieldErrors = Object.keys(error.errors).length > 0
      fail(error.errors, hasFieldErrors ? undefined : error.message)
    }
  }

  return (
    <form ref={form} noValidate onSubmit={handleSubmit} className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">{title}</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="px-4">
            <Link to={cancelTo}>취소</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            저장
          </Button>
        </div>
      </header>

      {formError && <Alert>{formError}</Alert>}

      <Section title="기본 정보">
        <Row>
          <Field id="jobTitle" label="공고 제목" required error={errors.jobTitle} className="flex-[1_1_240px]">
            <Input {...control('jobTitle')} maxLength={255} aria-required="true" />
          </Field>
          <Field
            id="companyId"
            label="회사"
            required
            error={errors.companyId}
            className="flex-[1_1_240px]"
            footer={
              <AddCompanyDialog
                companies={allCompanies}
                onOutdated={companies.retry}
                onAdded={(company) => {
                  setAddedCompanies((current) => [...current, company])
                  setValue('companyId', String(company.id))
                }}
              />
            }
          >
            <OptionSelect
              {...pickerControl('companyId')}
              aria-required="true"
              options={allCompanies.map((company) => ({ value: String(company.id), label: company.companyName }))}
              placeholder={companies.isLoading ? '불러오는 중' : '회사 선택'}
              emptyMessage={companies.isLoading ? '불러오는 중' : '등록한 회사가 없습니다.'}
            />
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
        <Field id="team" label="업무 분야" error={errors.team}>
          <Input {...control('team')} maxLength={255} placeholder="결제·정산, 플랫폼 등" />
        </Field>
        <Field
          id="jobUrl"
          label="공고 URL"
          error={errors.jobUrl}
          footer={<DuplicateUrlWarning url={values.jobUrl} ignoreJobId={jobId} />}
        >
          <Input {...control('jobUrl')} type="url" />
        </Field>
      </Section>

      <Section title="지원 정보">
        <Row>
          <Field id="appliedStatus" label="상태" required error={errors.appliedStatus} className="flex-[1_1_180px]">
            <OptionSelect
              {...pickerControl('appliedStatus')}
              aria-required="true"
              options={toOptions(STATUS_LABELS)}
              placeholder="상태 선택"
            />
          </Field>
          <Field id="deadline" label="마감일" error={errors.deadline} className="flex-[1_1_180px]">
            <DatePicker {...pickerControl('deadline')} isClearable />
          </Field>
          <Field id="deadlineTime" label="마감 시간" className="flex-[1_1_110px]">
            <Input {...control('deadlineTime')} type="time" />
          </Field>
          <Field id="appliedDate" label="지원일" error={errors.appliedDate} className="flex-[1_1_180px]">
            <DatePicker {...pickerControl('appliedDate')} isClearable />
          </Field>
        </Row>
        <Field id="resumeVersion" label="이력서 버전" error={errors.resumeVersion}>
          <Input {...control('resumeVersion')} maxLength={255} placeholder="보낸 이력서 이름" />
        </Field>
      </Section>

      <Section title="근무 조건">
        <Row>
          <Field id="source" label="출처" error={errors.source} className="flex-[1_1_200px]">
            <Input {...control('source')} maxLength={255} placeholder="LinkedIn, Indeed 등" />
          </Field>
          <Field id="location" label="지역" error={errors.location} className="flex-[1_1_200px]">
            <Input {...control('location')} maxLength={255} placeholder="서울 성수" />
          </Field>
        </Row>
        <Row>
          <Field id="workType" label="근무 형태" error={errors.workType} className="flex-[1_1_200px]">
            <OptionSelect
              {...pickerControl('workType')}
              options={toOptions(WORK_TYPE_LABELS)}
              placeholder="선택 안 함"
              isClearable
            />
          </Field>
        </Row>
        <Row>
          <Field id="salaryCurrency" label="통화 단위" error={errors.salaryCurrency} className="flex-[1_1_120px]">
            <OptionSelect
              {...pickerControl('salaryCurrency')}
              options={toOptions(CURRENCY_LABELS)}
              placeholder="통화 선택"
            />
          </Field>
          <Field id="salaryMin" label="연봉 최소" error={errors.salaryMin} className="flex-[2_1_160px]">
            <Input {...amountControl('salaryMin')} placeholder="최소" />
          </Field>
          <Field id="salaryMax" label="연봉 최대" error={errors.salaryMax} className="flex-[2_1_160px]">
            <Input {...amountControl('salaryMax')} placeholder="최대" />
          </Field>
        </Row>
        {salaryText && !values.salaryMin && !values.salaryMax && (
          <p className="text-[13px] wrap-anywhere text-muted-foreground">
            이전에 입력한 연봉: {salaryText}. 금액을 입력하면 이 내용 대신 표시됩니다.
          </p>
        )}
      </Section>

      <Section title="내용">
        <Field id="jobDescription" label="공고 내용" error={errors.jobDescription}>
          <Textarea
            {...control('jobDescription')}
            rows={6}
            placeholder="공고 전문을 붙여 넣으세요. 마감 후에는 원본이 사라질 수 있습니다."
          />
        </Field>
        <Field id="coverLetter" label="자기소개서" error={errors.coverLetter}>
          <Textarea {...control('coverLetter')} rows={5} placeholder="제출한 자기소개서를 붙여 넣으세요." />
        </Field>
      </Section>
    </form>
  )
}

function toOptions(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-wrap gap-x-10 gap-y-5 border-t pt-8">
      <h2 className="flex-[1_1_140px] text-base font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="flex min-w-0 flex-[5_1_420px] flex-col gap-5">{children}</div>
    </section>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-5">{children}</div>
}
