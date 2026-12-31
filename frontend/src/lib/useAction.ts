import { useState } from 'react'

import { ApiError } from './api'

interface FailureTexts {
  /** What did not work. */
  title: string
  /** What is still the case. */
  description: string
}

export interface Failure extends FailureTexts {
  /** The reason. */
  message: string
  retry: () => void
}

/** Runs a request from a button that stays on the page. `useSave` is for forms, which close after a success. */
export function useAction() {
  const [isRunning, setIsRunning] = useState(false)
  const [message, setMessage] = useState<string>()
  const [failure, setFailure] = useState<Failure>()

  /** With texts, a failure is for `FailureToast`. Without them, only `message` says why. */
  async function run(action: () => Promise<void>, texts?: FailureTexts) {
    if (isRunning) return
    setIsRunning(true)
    setMessage(undefined)
    setFailure(undefined)
    try {
      await action()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setMessage(error.message)
      if (texts) setFailure({ ...texts, message: error.message, retry: () => void run(action, texts) })
    } finally {
      setIsRunning(false)
    }
  }

  return { isRunning, message, failure, dismissFailure: () => setFailure(undefined), run }
}
