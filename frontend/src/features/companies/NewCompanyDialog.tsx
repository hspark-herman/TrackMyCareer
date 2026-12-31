import { useState } from 'react'
import { useNavigate } from 'react-router'

import { FormDialogContent } from '@/components/FormDialogContent'
import { Icon, PLUS_ICON } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'

import { CompanyForm } from './CompanyForm'
import type { Company } from './types'

interface NewCompanyDialogProps {
  companies: Company[]
  /** Reloads the companies. */
  onChanged: () => void
}

/** The "새 회사 추가" button of the company list. After saving, it can go on to a new job of that company. */
export function NewCompanyDialog({ companies, onChanged }: NewCompanyDialogProps) {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [addsJob, setAddsJob] = useState(true)

  function open(isOpen: boolean) {
    setIsOpen(isOpen)
    if (isOpen) setAddsJob(true)
  }

  return (
    <Dialog open={isOpen} onOpenChange={open}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Icon path={PLUS_ICON} />새 회사 추가
        </Button>
      </DialogTrigger>
      <FormDialogContent title="새 회사 추가" description="아직 지원하지 않았어도 지금 등록해 두세요.">
        <CompanyForm
          companies={companies}
          onDuplicate={onChanged}
          onSaved={({ id }) => {
            if (addsJob) return navigate(`/jobs/new?companyId=${id}`)
            setIsOpen(false)
            onChanged()
          }}
          option={
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox checked={addsJob} onCheckedChange={(checked) => setAddsJob(checked === true)} />
              저장 후 공고 추가하기
            </label>
          }
        />
      </FormDialogContent>
    </Dialog>
  )
}
