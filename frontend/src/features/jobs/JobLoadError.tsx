import { Link } from 'react-router'

import { SEARCH_ICON } from '@/components/Icon'
import { LoadError } from '@/components/LoadError'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/lib/api'

/** For the pages of one job, which may not exist. */
export function JobLoadError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  // The server answers 400 when the id in the address is not a number.
  if (error.status !== 404 && error.status !== 400) return <LoadError error={error} onRetry={onRetry} />

  return (
    <StatePanel
      icon={SEARCH_ICON}
      title="공고를 찾을 수 없습니다"
      description="삭제되었거나 주소가 잘못되었습니다. 보관한 공고라면 보관됨 목록에서 찾을 수 있습니다."
      actions={
        <>
          <Button asChild>
            <Link to="/jobs">모든 공고 보기</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/jobs?archived=true">보관됨 보기</Link>
          </Button>
        </>
      }
    />
  )
}
