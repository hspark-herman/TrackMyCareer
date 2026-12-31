import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

import { CompanyForm } from './CompanyForm'
import type { Company } from './types'

interface EditCompanyDialogProps {
  company: Company
  companies?: Company[]
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
  /** Puts the focus back once the dialog is gone. */
  restoreFocus: () => void
}

export function EditCompanyDialog({ company, companies, isOpen, onClose, onSaved, restoreFocus }: EditCompanyDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        <DialogTitle>회사 수정</DialogTitle>
        <CompanyForm
          company={company}
          companies={companies}
          onSaved={() => {
            onClose()
            onSaved()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
