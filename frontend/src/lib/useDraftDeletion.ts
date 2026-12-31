import { useState } from 'react'

import { apiDelete, apiPost } from './api'
import type { Draft } from './draft'
import { useAction } from './useAction'

interface Options<T> {
  /** What a failure leaves as it was. */
  failures: Record<'remove' | 'undo', (item: T) => { title: string; description: string }>
  onReload: () => void
  /** Called when the button that was pressed disappears. */
  onButtonGone: () => void
}

/** Deletes drafts without a question, and brings them back one by one. */
export function useDraftDeletion<T extends { draft: Draft }>({ failures, onReload, onButtonGone }: Options<T>) {
  const { failure, dismissFailure, run } = useAction()
  /** The drafts deleted on this page. */
  const [deleted, setDeleted] = useState<T[]>([])
  const last = deleted[deleted.length - 1]

  const remove = (item: T) =>
    run(async () => {
      await apiDelete(`/api/drafts/${item.draft.id}`)
      setDeleted((current) => [...current, item])
      onReload()
      onButtonGone()
    }, failures.remove(item))

  const undo = () =>
    run(async () => {
      const { kind, content, savedAt } = last.draft
      // With its earlier time, the draft goes back to the same place in the list.
      await apiPost('/api/drafts', { kind, content, savedAt })
      setDeleted((current) => current.slice(0, -1))
      onReload()
    }, failures.undo(last))

  return {
    remove,
    undo,
    /** The last one that can be brought back, unless a failure has to be shown instead. */
    lastDeleted: failure ? undefined : last,
    failure,
    dismissFailure,
  }
}
