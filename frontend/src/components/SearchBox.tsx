import { useEffect, useRef, useState } from 'react'

import { Icon, SEARCH_ICON } from '@/components/Icon'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const DELAY_MS = 300

interface SearchBoxProps {
  label: string
  placeholder: string
  search: string
  onSearch: (search: string) => void
  /** Searches shortly after the user stops typing. Otherwise only Enter searches. */
  isLive: boolean
  className?: string
}

export function SearchBox({ label, placeholder, search, onSearch, isLive, className }: SearchBoxProps) {
  const [value, setValue] = useState(search)
  const lastSearch = useRef(search)

  // Follow changes made outside this box, such as the browser's back button.
  useEffect(() => {
    if (search !== lastSearch.current) {
      lastSearch.current = search
      setValue(search)
    }
  }, [search])

  // Text typed on another page but never searched for must not filter the list when it opens.
  useEffect(() => {
    if (isLive) setValue(lastSearch.current)
  }, [isLive])

  useEffect(() => {
    const next = value.trim()
    if (!isLive || next === search) return
    const timer = setTimeout(() => {
      lastSearch.current = next
      onSearch(next)
    }, DELAY_MS)
    return () => clearTimeout(timer)
  }, [value, search, onSearch, isLive])

  return (
    <form
      role="search"
      className={cn('relative min-w-0 flex-[0_1_280px]', className)}
      onSubmit={(event) => {
        event.preventDefault()
        lastSearch.current = value.trim()
        onSearch(value.trim())
      }}
    >
      <Icon path={SEARCH_ICON} className="absolute top-2.5 left-3 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        className="pl-9"
      />
    </form>
  )
}
