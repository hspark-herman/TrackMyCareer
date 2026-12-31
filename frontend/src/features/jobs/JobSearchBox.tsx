import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/Icon'
import { Input } from '@/components/ui/input'

const DELAY_MS = 300

interface JobSearchBoxProps {
  search: string
  onSearch: (search: string) => void
  /** Searches shortly after the user stops typing. Otherwise only Enter searches. */
  isLive: boolean
}

export function JobSearchBox({ search, onSearch, isLive }: JobSearchBoxProps) {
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
      className="relative min-w-0 flex-[0_1_280px]"
      onSubmit={(event) => {
        event.preventDefault()
        lastSearch.current = value.trim()
        onSearch(value.trim())
      }}
    >
      <Icon path="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5" className="absolute top-2.5 left-3 text-muted-foreground" />
      <Input
        type="search"
        aria-label="공고 검색"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="공고, 회사, 메모 검색"
        className="pl-9"
      />
    </form>
  )
}
