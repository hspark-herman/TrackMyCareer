import { useEffect, useState, type ReactNode } from 'react'

const DELAY_MS = 300

interface LoadingProps {
  /** What screen readers are told. */
  label?: string
  className?: string
  /** Placeholders in the layout of what is loading. */
  children: ReactNode
}

/** Shows placeholders, but only when loading takes long enough to notice. Otherwise they would just flicker. */
export function Loading({ label = '불러오는 중입니다', className, children }: LoadingProps) {
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  if (!isSlow) return null
  return (
    <div aria-busy="true" className={className}>
      <p role="status" className="sr-only">
        {label}
      </p>
      {children}
    </div>
  )
}
