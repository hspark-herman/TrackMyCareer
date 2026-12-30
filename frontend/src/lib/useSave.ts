import { useState } from 'react'

import { ApiError } from './api'

/** Runs a request that changes data, and keeps the messages to show when it fails. */
export function useSave() {
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string>()

  function clearErrors() {
    setErrors({})
    setMessage(undefined)
  }

  /** After a success `isSaving` stays true, because the caller closes the form or leaves the page. */
  async function save(action: () => Promise<void>) {
    if (isSaving) return
    setIsSaving(true)
    clearErrors()
    try {
      await action()
    } catch (error) {
      setIsSaving(false)
      if (!(error instanceof ApiError)) throw error
      setErrors(error.errors)
      if (Object.keys(error.errors).length === 0) setMessage(error.message)
    }
  }

  return { isSaving, errors, message, clearErrors, save }
}
