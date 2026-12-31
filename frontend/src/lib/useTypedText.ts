import { useCallback, useEffect, useRef, useState } from 'react'

const DELAY_MS = 300

interface TypedTextOptions {
  /** The text that is applied now. */
  applied: string
  onApply: (text: string) => void
  /** Applies shortly after the user stops typing. Otherwise only `apply` does. */
  isLive: boolean
}

/** The text of a field that filters a list or is saved while typing. It is trimmed when it is applied. */
export function useTypedText({ applied, onApply, isLive }: TypedTextOptions) {
  const [value, setValue] = useState(applied)
  const lastApplied = useRef(applied)

  // Follow changes made outside this field, such as the browser's back button.
  useEffect(() => {
    if (applied !== lastApplied.current) {
      lastApplied.current = applied
      setValue(applied)
    }
  }, [applied])

  // Text typed while it was not live, but never applied, must not filter the list when it opens.
  useEffect(() => {
    if (isLive) setValue(lastApplied.current)
  }, [isLive])

  const apply = useCallback(() => {
    const next = value.trim()
    lastApplied.current = next
    onApply(next)
  }, [value, onApply])

  useEffect(() => {
    if (!isLive || value.trim() === applied) return
    const timer = setTimeout(apply, DELAY_MS)
    return () => clearTimeout(timer)
  }, [value, applied, apply, isLive])

  return { value, setValue, apply }
}
