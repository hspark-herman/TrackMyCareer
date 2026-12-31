import { useEffect, useState } from 'react'

const MINUTE_IN_MS = 60 * 1000

/** The current time, updated every minute, so that the time left does not go stale on an open page. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE_IN_MS)
    return () => clearInterval(timer)
  }, [])

  return now
}
