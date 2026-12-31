import { Button } from '@/components/ui/button'
import type { Failure } from '@/lib/useAction'

import { Icon, WARNING_ICON } from './Icon'

/** Says which action failed, and offers to try it again. It takes the place of UndoToast, so show only one of them. */
export function FailureToast({ failure, onClose }: { failure?: Failure; onClose: () => void }) {
  if (!failure) return null
  return (
    <div
      role="alert"
      className="fixed right-6 bottom-6 z-40 flex max-w-[min(560px,calc(100%-48px))] items-center gap-3 rounded-lg border border-[#ffc9c9] bg-background py-3 pr-3 pl-4 shadow-[0_8px_24px_rgb(0_0_0/.12)]"
    >
      <Icon path={WARNING_ICON} className="text-destructive" />
      <div className="flex min-w-0 flex-col wrap-anywhere">
        <span className="font-medium">{failure.title}</span>
        <span className="text-[13px] text-muted-foreground">
          {failure.description} {failure.message}
        </span>
      </div>
      <Button variant="outline" size="sm" className="ml-2" onClick={failure.retry}>
        다시 시도
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="알림 닫기" className="text-muted-foreground" onClick={onClose}>
        <Icon path="M7 7l10 10M17 7L7 17" className="size-3.5" />
      </Button>
    </div>
  )
}
