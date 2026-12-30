import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert className="flex flex-col items-start gap-4">
      <p>{message}</p>
      <Button variant="outline" className="text-foreground" onClick={onRetry}>
        다시 시도
      </Button>
    </Alert>
  )
}
