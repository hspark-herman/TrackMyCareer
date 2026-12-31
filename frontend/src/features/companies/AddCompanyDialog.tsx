import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

import { CompanyForm } from './CompanyForm'
import type { Company } from './types'

interface AddCompanyDialogProps {
  companies: Pick<Company, 'id' | 'companyName'>[]
  onAdded: (company: Company) => void
  /** Called when the server knows a company that is missing from `companies`. */
  onOutdated: () => void
}

/** The "새 회사 추가" button of the job form and the dialog it opens. */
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
        <CompanyForm
          duplicateMessage="이미 등록된 회사입니다. 취소한 뒤 회사 목록에서 선택하세요."
          companies={companies}
          onDuplicate={onOutdated}
          onSaved={(company) => {
            onAdded(company)
            setIsOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
