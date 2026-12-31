import type { ReactNode } from 'react'

import type { Deletion } from '@/components/DeleteDialog'
import { withAnd } from '@/lib/korean'

import type { CompanySummary } from './types'

/**
 * How to delete a company, or why that is not possible.
 * @param jobsLink leads to the jobs that are in the way
 */
export function companyDeletion(
  { id, companyName, jobCount }: CompanySummary,
  onDeleted: Deletion['onDeleted'],
  jobsLink?: ReactNode,
): Deletion {
  const particle = withAnd(companyName).slice(companyName.length)
  const name = <strong className="font-medium text-foreground">{companyName}</strong>

  return {
    title: '이 회사를 삭제할까요?',
    description: (
      <>
        {name}
        {particle} 회사 소개가 삭제됩니다. 등록된 공고는 없습니다. 삭제한 뒤에는 되돌릴 수 없습니다.
      </>
    ),
    path: `/api/companies/${id}`,
    onDeleted,
    blocked:
      jobCount > 0
        ? {
            title: '삭제할 수 없는 회사입니다',
            description: (
              <>
                {name}에 등록된 공고가 {jobCount}건 있습니다. 공고를 먼저 삭제하거나 다른 회사로 옮긴 뒤 다시 시도하세요.
              </>
            ),
            action: jobsLink,
          }
        : undefined,
  }
}
