import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { apiPost, apiPut, ApiError } from './api'
import type { Draft, DraftKind } from './draft'
import { isDifferent } from './formValues'

/** How long typing has to stop before it is saved. */
const DELAY_MS = 1000
/** How long to wait before trying again. */
const RETRY_DELAY_MS = 10_000

export interface DraftOptions {
  kind: DraftKind
  /** The draft that the form was opened with. */
  saved?: Draft
  /** Tells this form from another one at the same path. See `useDraftPage`. */
  formId: string
  /** Puts the id of a new draft in the address, so that reloading opens it. */
  onCreated: (id: number) => void
}

interface Options<V> {
  /** Left out for a form that does not save drafts, such as the one for editing. */
  draft?: DraftOptions
  values: V
  initialValues: V
  /** Set while the form itself is being saved. */
  isPaused: boolean
  onStored: () => void
  onFailed: () => void
}

/** Saves the values of a form as a draft while typing, always as the same one. */
export function useDraft<V extends object>({ draft, values, initialValues, isPaused, onStored, onFailed }: Options<V>) {
  /** The values that the server has, or those of the untouched form. */
  const [storedValues, setStoredValues] = useState(initialValues)
  const [saved, setSaved] = useState(draft?.saved && { id: draft.saved.id, savedAt: draft.saved.savedAt, isManual: false })
  const [failure, setFailure] = useState<ApiError>()
  const isChanged = isDifferent(values, storedValues)

  // The loop below goes on while the form is rendered again, so it reads what is current from here.
  const current = useRef({ values, storedValues, id: saved?.id })
  const running = useRef<Promise<boolean>>(null)
  useLayoutEffect(() => {
    current.current.values = values
  }, [values])

  /** Saves what has changed, and also without a change when forced. Returns whether the server has the values. */
  function store(isForced = false): Promise<boolean> {
    running.current ??= storeChanges(isForced).finally(() => {
      running.current = null
    })
    return running.current
  }

  async function storeChanges(isForced: boolean): Promise<boolean> {
    if (!draft) return false
    let isDue = isForced
    // Typing may go on during a request.
    while (isDue || isDifferent(current.current.values, current.current.storedValues)) {
      isDue = false
      const content = current.current.values
      try {
        const { id, savedAt } = await send(draft.kind, content, current.current.id)
        const isNew = id !== current.current.id
        Object.assign(current.current, { id, storedValues: content })
        setStoredValues(content)
        setSaved({ id, savedAt, isManual: false })
        if (isNew) draft.onCreated(id)
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        setFailure(error)
        onFailed()
        return false
      }
    }
    setFailure(undefined)
    onStored()
    return true
  }

  /** For the button. Also saves a form that was not changed. */
  async function storeNow(): Promise<boolean> {
    const isStored = await store(true)
    if (isStored) setSaved((latest) => latest && { ...latest, isManual: true })
    return isStored
  }

  const latestStore = useRef(store)
  useLayoutEffect(() => {
    latestStore.current = store
  })
  const isWaiting = draft !== undefined && isChanged && !isPaused
  useEffect(() => {
    if (!isWaiting) return
    const timer = setTimeout(() => void latestStore.current(), failure ? RETRY_DELAY_MS : DELAY_MS)
    return () => clearTimeout(timer)
  }, [isWaiting, values, failure])

  return {
    isChanged,
    saved,
    failure,
    /** The id is also current inside a function that has been waiting. */
    getId: () => current.current.id,
    isStoring: () => running.current !== null,
    /** Waits for a request that is on its way. */
    settle: async () => {
      await running.current
    },
    store,
    storeNow,
  }
}

/** A draft that was deleted elsewhere is saved as a new one, because its text is still here. */
async function send(kind: DraftKind, content: object, id?: number): Promise<Draft> {
  if (id !== undefined) {
    try {
      return await apiPut<Draft>(`/api/drafts/${id}`, { content })
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error
    }
  }
  return apiPost<Draft>('/api/drafts', { kind, content })
}
