import { Link } from 'react-router'

import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <StatePanel
      icon="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18"
      title="페이지를 찾을 수 없습니다"
      description="주소를 다시 확인하거나 대시보드에서 시작하세요."
      actions={
        <Button asChild>
          <Link to="/">대시보드로 이동</Link>
        </Button>
      }
    />
  )
}
