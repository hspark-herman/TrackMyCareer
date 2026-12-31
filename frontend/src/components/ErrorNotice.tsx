import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/lib/api'

/** Says that a part of a page could not be loaded. `LoadError` is for a whole page. */
export function ErrorNotice({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return (
    <Alert className="flex flex-col items-start gap-4">
      <p>{error.message}</p>
      <Button variant="outline" className="text-foreground" onClick={onRetry}>
        다시 시도
      </Button>
    </Alert>
  )
}
