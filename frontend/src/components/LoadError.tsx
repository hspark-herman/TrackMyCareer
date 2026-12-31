import { Button } from '@/components/ui/button'
import type { ApiError } from '@/lib/api'

import { Icon, WARNING_ICON } from './Icon'
import { StatePanel } from './StatePanel'

/** Takes the place of a page whose data could not be loaded. `ErrorNotice` is for a part of a page. */
export function LoadError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return (
    <StatePanel
      isError
      icon={WARNING_ICON}
      title="데이터를 불러오지 못했습니다"
      description={`${
        error.isUnreachable
          ? '서버에 연결할 수 없습니다. 서버가 실행 중인지 확인한 뒤 다시 시도하세요.'
          : error.message
      } 저장해 둔 데이터는 그대로 있습니다.`}
      actions={
        <Button onClick={onRetry}>
          <Icon path="M20 11a8 8 0 0 0-14.5-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 4L20 15M20 20v-5h-5" />
          다시 시도
        </Button>
      }
    />
  )
}
