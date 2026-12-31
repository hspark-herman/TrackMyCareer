import { Button } from '@/components/ui/button'

/** Says what was just changed. Always rendered, so that screen readers announce the message when it appears. */
export function UndoToast({ message, onUndo }: { message?: string; onUndo: () => void }) {
  return (
    <div role="status" className="fixed right-6 bottom-6 z-40 max-w-[calc(100%-48px)]">
      {message && (
        <div className="flex items-center gap-4 rounded-lg border bg-background py-3 pr-3 pl-4.5 shadow-[0_8px_24px_rgb(0_0_0/.12)]">
          <span>{message}</span>
          <Button variant="outline" size="sm" onClick={onUndo}>
            실행 취소
          </Button>
        </div>
      )}
    </div>
  )
}
