import { useState, type FormEvent, type ReactNode } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { apiPost, apiPut, ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'

import type { Company } from './types'

interface CompanyFormProps {
  /** The company to edit. Without it, the form adds one. */
  company?: Company
  /** The companies whose names are taken, as far as they are known. The server checks this again. */
  companies?: Pick<Company, 'id' | 'companyName'>[]
  duplicateMessage?: string
  /** Called when only the server knew that the name is taken. */
  onDuplicate?: () => void
  onSaved: (company: Company) => void
  /** Shown on the left of the buttons. */
  option?: ReactNode
}

/** The form in the dialogs that add or edit a company. */
export function CompanyForm({
  company,
  companies = [],
  duplicateMessage = '이미 등록된 회사 이름입니다. 다른 이름을 입력하세요.',
  onDuplicate,
  onSaved,
  option,
}: CompanyFormProps) {
  const [name, setName] = useState(company?.companyName ?? '')
  const [industry, setIndustry] = useState(company?.industry ?? '')
  const [about, setAbout] = useState(company?.about ?? '')
  const [nameError, setNameError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  const normalized = name.trim().toLowerCase()
  const isDuplicate = companies.some(
    (other) => other.id !== company?.id && other.companyName.toLowerCase() === normalized,
  )
  const shownNameError = isDuplicate ? duplicateMessage : nameError

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // React events pass through portals, so this would also submit the job form around the dialog.
    event.stopPropagation()
    if (isDuplicate || isSaving) return
    setIsSaving(true)
    setFormError(undefined)
    try {
      const request = { companyName: name, industry: industry.trim() || null, about: about.trim() || null }
      onSaved(
        await (company
          ? apiPut<Company>(`/api/companies/${company.id}`, request)
          : apiPost<Company>('/api/companies', request)),
      )
    } catch (error) {
      setIsSaving(false)
      if (!(error instanceof ApiError)) throw error
      if (error.status === 409) {
        setNameError(duplicateMessage)
        onDuplicate?.()
      } else if (error.errors.companyName) {
        setNameError(error.errors.companyName)
      } else {
        setFormError(error.message)
      }
    }
  }

  const buttons = (
    <>
      <DialogClose asChild>
        <Button type="button" variant="outline" size="lg">
          취소
        </Button>
      </DialogClose>
      <Button type="submit" size="lg" disabled={isDuplicate || isSaving}>
        {company ? '저장' : '추가'}
      </Button>
    </>
  )

  return (
    <form noValidate onSubmit={handleSubmit} className={cn('flex flex-col', option ? 'gap-5' : 'gap-6')}>
      <Field id="company-name" label="회사 이름" required error={shownNameError}>
        <Input
          id="company-name"
          value={name}
          maxLength={255}
          placeholder="회사 이름"
          aria-required="true"
          aria-invalid={shownNameError ? true : undefined}
          aria-describedby={shownNameError ? 'company-name-error' : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(undefined)
          }}
        />
      </Field>
      <Field id="company-industry" label="업종">
        <Input
          id="company-industry"
          value={industry}
          maxLength={255}
          placeholder="결제 인프라, 커머스 등"
          onChange={(event) => setIndustry(event.target.value)}
        />
      </Field>
      <Field id="company-about" label="회사 소개">
        <Textarea
          id="company-about"
          rows={4}
          value={about}
          placeholder="어떤 회사인지 간단히 적어 두세요."
          onChange={(event) => setAbout(event.target.value)}
        />
      </Field>
      {formError && <Alert>{formError}</Alert>}
      {option ? (
        <DialogFooter className="-mx-6 -mb-6 flex-wrap items-center gap-3 border-t px-6 py-4">
          {option}
          <div className="ml-auto flex gap-2">{buttons}</div>
        </DialogFooter>
      ) : (
        <DialogFooter>{buttons}</DialogFooter>
      )}
    </form>
  )
}
