import { useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'

import { RecordMenu } from '@/components/RecordMenu'
import { Button } from '@/components/ui/button'

import { companyDeletion } from './companyDeletion'
import { EditCompanyDialog } from './EditCompanyDialog'
import type { CompanySummary } from './types'

export interface CompanyMenuProps {
  company: CompanySummary
  companies: CompanySummary[]
  /** Reloads the companies. */
  onChanged: () => void
  /** Gets the focus after the company was deleted. */
  fallbackFocus: RefObject<HTMLElement | null>
  className?: string
}

/** The menu of a company in the list. */
export function CompanyMenu({ company, companies, onChanged, fallbackFocus, className }: CompanyMenuProps) {
  const [isEditing, setIsEditing] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  return (
    <>
      <RecordMenu
        label={`${company.companyName} 메뉴`}
        edit={() => setIsEditing(true)}
        deletion={companyDeletion(
          company,
          onChanged,
          <Button asChild size="lg">
            <Link to={`/companies/${company.id}`}>공고 보기</Link>
          </Button>,
        )}
        buttonRef={button}
        fallbackFocus={fallbackFocus}
        className={className}
      />
      <EditCompanyDialog
        company={company}
        companies={companies}
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        onSaved={onChanged}
        restoreFocus={() => button.current?.focus()}
      />
    </>
  )
}
