import { useEffect } from 'react'

import { Button } from '@/components/ui/button'

import { Icon } from './Icon'

const SHOWN_MS = 6000

/**
 * Says what was done when there is nothing to undo, and closes on its own. It takes the place of UndoToast, so show only
 * one of them. Always rendered, so that screen readers announce the message when it appears.
 */
export function DoneToast({ message, onClose }: { message?: string; onClose: () => void }) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onClose, SHOWN_MS)
    return () => clearTimeout(timer)
  }, [message, onClose])

  return (
    <div role="status" className="fixed right-6 bottom-6 z-40 max-w-[calc(100%-48px)]">
      {message && (
        <div className="flex items-center gap-3 rounded-lg border bg-background py-3 pr-3 pl-4.5 shadow-[0_8px_24px_rgb(0_0_0/.12)]">
          <span>{message}</span>
          <Button variant="ghost" size="icon-sm" aria-label="알림 닫기" className="text-muted-foreground" onClick={onClose}>
            <Icon path="M7 7l10 10M17 7L7 17" className="size-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
