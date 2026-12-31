import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import { useBlocker } from 'react-router'

import { ApiError } from './api'
import { isDifferent } from './formValues'
import { forgetUnsaved, keepUnsaved, readUnsaved, unsavedDraftKey } from './unsavedInput'
import { useDraft, type DraftOptions } from './useDraft'

type Texts<V> = Partial<Record<keyof V, string>>

/** The fields that hold text. */
type TextField<V> = { [K in keyof V]: V[K] extends string ? K : never }[keyof V] & string

interface EditFormOptions<V, S> {
  /** Where the input is kept after saving failed. */
  storageKey: string
  emptyValues: V
  initialValues: V
  /** The fields that can have an error, in the order of the form. */
  fieldLabels: Texts<V>
  /** Fields that the server checks together, so that a change to one can correct the others. */
  linkedFields?: (keyof V)[][]
  /** Saves the input as a draft while typing. Then leaving asks nothing, unless that fails. */
  draft?: DraftOptions
  /** Saves the values, and removes the draft they come from. The form shows the message of an ApiError that this throws. */
  onSave: (values: V, draftId?: number) => Promise<S>
  /** Finds the field for each error of the server, when their names differ. */
  toFieldErrors?: (errors: Record<string, string>, values: V) => Texts<V>
}

/**
 * The state of a form that has its own page: its values and errors, saving, its draft, leaving with unsaved changes, and
 * keeping the input in the browser when saving fails. `EditForm` shows it.
 */
export function useEditForm<V extends object, S>({
  storageKey,
  emptyValues,
  initialValues,
  fieldLabels,
  linkedFields = [],
  draft: draftOptions,
  onSave,
  toFieldErrors = (errors) => errors as Texts<V>,
}: EditFormOptions<V, S>) {
  const [savedValues] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<Texts<V>>({})
  const [failure, setFailure] = useState<ApiError>()
  const [isSaving, setIsSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const fieldNames = Object.keys(fieldLabels) as (keyof V & string)[]

  /** What an earlier visit could not save, until it is continued or thrown away. */
  const openedKey = draftOptions?.saved ? unsavedDraftKey(storageKey, draftOptions.saved.id) : storageKey
  const [unsaved, setUnsaved] = useState(() => {
    const found = readUnsaved(openedKey, emptyValues)
    // The changes may have been taken back before leaving.
    return found && isDifferent(found.values, initialValues) ? found : null
  })
  /** Set after saving failed. From then on, every change is kept in the browser. */
  const [isKeeping, setIsKeeping] = useState(false)
  const [keptAt, setKeptAt] = useState<string | null>(null)
  /** Where the input is kept now. */
  const keptKey = useRef<string>(null)

  const draft = useDraft({
    draft: draftOptions && { ...draftOptions, onCreated: (id) => !isLeaving.current && draftOptions.onCreated(id) },
    values,
    initialValues,
    isPaused: isSaving,
    onStored: () => {
      stopKeeping()
      setIsKeeping(false)
      setKeptAt(null)
    },
    // The input of an earlier visit is in the same place, until it is continued or thrown away.
    onFailed: () => setIsKeeping((isKept) => isKept || !unsaved),
  })
  const currentKey = draft.saved ? unsavedDraftKey(storageKey, draft.saved.id) : storageKey

  // Before the browser paints, so that SaveFailure never says that nothing is kept when it is.
  useLayoutEffect(() => {
    if (!isKeeping) return
    keptKey.current = currentKey
    setKeptAt(keepUnsaved(currentKey, values))
  }, [isKeeping, values, currentKey])

  /** Leaves the input of an earlier visit alone, unless it was continued here. */
  function stopKeeping() {
    if (keptKey.current) forgetUnsaved(keptKey.current)
    keptKey.current = null
  }

  function continueUnsaved() {
    if (!unsaved) return
    forgetUnsaved(openedKey)
    setValues(unsaved.values)
    setErrors({})
    setIsKeeping(true)
    setUnsaved(null)
  }

  function discardUnsaved() {
    forgetUnsaved(openedKey)
    setUnsaved(null)
  }

  const isDrafting = draftOptions !== undefined
  const isChanged = isDrafting ? draft.isChanged : isDifferent(values, savedValues)
  /** Set once the form is saved, when nothing can be lost anymore. */
  const isDone = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (isChanged || draft.isStoring()) &&
      !isDone.current &&
      (currentLocation.pathname !== nextLocation.pathname ||
        // Another form at the same path, unlike the draft of this one that is put in the address.
        (isDrafting && nextLocation.state?.formId !== draftOptions.formId)),
  )
  const isBlocked = blocker.state === 'blocked'

  // Leaving saves the last changes as a draft first. It only asks when that is not possible.
  const isLeaving = useRef(false)
  const [isLeaveAsked, setIsLeaveAsked] = useState(false)
  const latest = useRef({ blocker, store: draft.store })
  useLayoutEffect(() => {
    latest.current = { blocker, store: draft.store }
    isLeaving.current = isBlocked
  })
  useEffect(() => {
    if (!isBlocked || !isDrafting) return
    let isCurrent = true
    void latest.current.store().then((isStored) => {
      if (!isCurrent) return
      if (isStored) latest.current.blocker.proceed?.()
      else setIsLeaveAsked(true)
    })
    return () => {
      isCurrent = false
      setIsLeaveAsked(false)
    }
  }, [isBlocked, isDrafting])

  // Closing the tab or reloading does not go through the router. The browser asks with its own words.
  useEffect(() => {
    if (!isChanged) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isDone.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isChanged])

  /** Returns whether there was an error to go to. */
  function focusFirstError(): boolean {
    const control = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
    control?.focus()
    return control !== null && control !== undefined
  }

  // Runs after a failed save, because `errors` also changes when an error is cleared by typing.
  const [failedSaves, setFailedSaves] = useState(0)
  useEffect(() => {
    if (failedSaves > 0) focusFirstError()
  }, [failedSaves])

  function setValue<K extends keyof V>(name: K, value: V[K]) {
    setValues((current) => ({ ...current, [name]: value }))
    const corrected = linkedFields.find((fields) => fields.includes(name)) ?? [name]
    setErrors((current) => ({ ...current, ...Object.fromEntries(corrected.map((field) => [field, undefined])) }))
  }

  /** Returns what was saved, or nothing when saving failed and the form shows why. */
  async function save(): Promise<S | undefined> {
    if (isSaving) return
    setIsSaving(true)
    setErrors({})
    setFailure(undefined)
    try {
      // A draft that arrives after the job would stay behind.
      await draft.settle()
      const saved = await onSave(values, draft.getId())
      isDone.current = true
      stopKeeping()
      return saved
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setIsSaving(false)
        throw error
      }
      const fieldErrors = toFieldErrors(error.errors, values)
      setErrors(fieldErrors)
      if (!fieldNames.some((name) => fieldErrors[name])) {
        // The input was not the reason, so it is worth keeping.
        const isDrafted = isDrafting && (await draft.store(draft.getId() === undefined))
        setFailure(error)
        if (!isDrafted) {
          setUnsaved(null)
          setIsKeeping(true)
        }
      }
      setIsSaving(false)
      setFailedSaves((count) => count + 1)
    }
  }

  /** Set after the button for it failed. Saving while typing fails silently, because the browser keeps the input. */
  const [isDraftAsked, setIsDraftAsked] = useState(false)
  async function saveDraft() {
    setIsDraftAsked(false)
    if (await draft.storeNow()) setFailure(undefined)
    else setIsDraftAsked(true)
  }

  /** The props for a Field and for the control inside it, which has the name of the field as its id. */
  function bind(hints: Texts<V> = {}) {
    const field = (name: keyof V & string) => ({ id: name, error: errors[name], hint: hints[name] })
    const shared = (name: TextField<V>) => ({
      id: name,
      value: values[name] as string,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : hints[name] ? `${name}-hint` : undefined,
    })
    return {
      field,
      control: (name: TextField<V>) => ({
        ...shared(name),
        name,
        onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          setValue(name, event.target.value as V[typeof name]),
      }),
      /** For the controls that are not native. */
      pickerControl: (name: TextField<V>) => ({
        ...shared(name),
        onValueChange: (value: string) => setValue(name, value as V[typeof name]),
      }),
    }
  }

  return {
    values,
    savedValues,
    setValue,
    errors,
    errorFields: fieldNames.filter((name) => errors[name]).map((name) => ({ id: name, label: fieldLabels[name]! })),
    failure,
    isSaving,
    isChanged,
    save,
    unsaved,
    continueUnsaved,
    discardUnsaved,
    stopKeeping,
    keptAt,
    isDrafting,
    /** When the draft was last saved, unless that fails by now. */
    savedDraft: draft.failure ? undefined : draft.saved,
    draftFailure: isDraftAsked ? draft.failure : undefined,
    saveDraft,
    blocker,
    /** Whether to ask before leaving. */
    isLeaveAsked: isBlocked && (!isDrafting || isLeaveAsked),
    focusFirstError,
    formRef,
    bind,
  }
}

export type EditFormState<V extends object, S> = ReturnType<typeof useEditForm<V, S>>
