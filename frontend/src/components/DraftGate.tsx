import type { ReactNode } from 'react'
import { Link } from 'react-router'

import type { Draft, DraftKind } from '@/lib/draft'
import { useApiGet } from '@/lib/useApiGet'

import { SEARCH_ICON } from './Icon'
import { LoadError } from './LoadError'
import { StatePanel } from './StatePanel'
import { Button } from './ui/button'

interface DraftGateProps {
  /** As it is in the address. Null for a form that starts without a draft. */
  draftId: string | null
  kind: DraftKind
  loading: ReactNode
  /** What to say when there is no such draft, and the list to go to. */
  notFound: { title: string; listPath: string; listLabel: string }
  children: (draft?: Draft) => ReactNode
}

/** Loads the draft of a form before it shows the form. */
export function DraftGate({ draftId, kind, loading, notFound, children }: DraftGateProps) {
  const { data: draft, error, retry } = useApiGet<Draft>(draftId && `/api/drafts/${encodeURIComponent(draftId)}`)

  // The server answers 400 when the id in the address is not a number.
  if (error && error.status !== 404 && error.status !== 400) return <LoadError error={error} onRetry={retry} />
  if (error || (draft && draft.kind !== kind)) {
    return (
      <StatePanel
        icon={SEARCH_ICON}
        title={notFound.title}
        description="이미 저장했거나 삭제했을 수 있습니다."
        actions={
          <Button asChild>
            <Link to={notFound.listPath}>{notFound.listLabel}</Link>
          </Button>
        }
      />
    )
  }
  if (draftId && !draft) return loading
  return children(draft)
}
