import { formatDate } from '@/lib/date'

import type { Interview } from './types'

export function DeleteDescription({ interviewAt, title }: Pick<Interview, 'interviewAt' | 'title'>) {
  return (
    <>
      <strong className="font-medium text-foreground">
        {formatDate(interviewAt)} {title}
      </strong>{' '}
      기록이 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없습니다.
    </>
  )
}
