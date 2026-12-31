import { useState } from 'react'

import { ApiError } from './api'

/** Runs a request from a button that stays on the page. `useSave` is for forms, which close after a success. */
export function useAction() {
  const [isRunning, setIsRunning] = useState(false)
  const [message, setMessage] = useState<string>()

  async function run(action: () => Promise<void>) {
    if (isRunning) return
    setIsRunning(true)
    setMessage(undefined)
    try {
      await action()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setMessage(error.message)
    } finally {
      setIsRunning(false)
    }
  }

  return { isRunning, message, run }
}
