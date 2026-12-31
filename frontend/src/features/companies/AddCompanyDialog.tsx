import { useState, type FormEvent } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { apiPost, ApiError } from '@/lib/api'

import type { Company } from './types'

const DUPLICATE_MESSAGE = '이미 등록된 회사입니다. 취소한 뒤 회사 목록에서 선택하세요.'

interface AddCompanyDialogProps {
  companies: Company[]
  onAdded: (company: Company) => void
  /** Called when the server knows a company that is missing from `companies`. */
  onOutdated: () => void
}

/** The "새 회사 추가" button and the dialog it opens. */
export function AddCompanyDialog({ companies, onAdded, onOutdated }: AddCompanyDialogProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="link"
          size="link"
          className="text-[13px] font-medium text-foreground underline underline-offset-4"
        >
          새 회사 추가
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>새 회사 추가</DialogTitle>
        <AddCompanyForm
          companies={companies}
          onOutdated={onOutdated}
          onAdded={(company) => {
            onAdded(company)
            setIsOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function AddCompanyForm({ companies, onAdded, onOutdated }: AddCompanyDialogProps) {
  const [name, setName] = useState('')
  const [industry, setIndustry] = useState('')
  const [about, setAbout] = useState('')
  const [nameError, setNameError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  const normalized = name.trim().toLowerCase()
  const isDuplicate = companies.some((company) => company.companyName.toLowerCase() === normalized)
  const shownNameError = isDuplicate ? DUPLICATE_MESSAGE : nameError

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // React events pass through portals, so this would also submit the job form around the dialog.
    event.stopPropagation()
    if (isDuplicate || isSaving) return
    setIsSaving(true)
    setFormError(undefined)
    try {
      onAdded(
        await apiPost<Company>('/api/companies', {
          companyName: name,
          industry: industry.trim() || null,
          about: about.trim() || null,
        }),
      )
    } catch (error) {
      setIsSaving(false)
      if (!(error instanceof ApiError)) throw error
      if (error.status === 409) {
        setNameError(DUPLICATE_MESSAGE)
        onOutdated()
      } else if (error.errors.companyName) {
        setNameError(error.errors.companyName)
      } else {
        setFormError(error.message)
      }
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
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
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg">
            취소
          </Button>
        </DialogClose>
        <Button type="submit" size="lg" disabled={isDuplicate || isSaving}>
          추가
        </Button>
      </DialogFooter>
    </form>
  )
}
