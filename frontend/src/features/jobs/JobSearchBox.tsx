import { useEffect, useRef, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const DELAY_MS = 300

/** Searches shortly after the user stops typing. */
export function JobSearchBox({ search, onSearch }: { search: string; onSearch: (search: string) => void }) {
  const [value, setValue] = useState(search)
  const lastSearch = useRef(search)

  // Follow changes made outside this box, such as the browser's back button.
  useEffect(() => {
    if (search !== lastSearch.current) {
      lastSearch.current = search
      setValue(search)
    }
  }, [search])

  useEffect(() => {
    const next = value.trim()
    if (next === search) return
    const timer = setTimeout(() => {
      lastSearch.current = next
      onSearch(next)
    }, DELAY_MS)
    return () => clearTimeout(timer)
  }, [value, search, onSearch])

  return (
    <Label className="flex items-center gap-3 rounded-md text-muted-foreground focus-within:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-4">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5" />
      </svg>
      <span className="sr-only">공고 검색</span>
      <Input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="공고 제목, 회사, 메모에서 검색"
        className="min-w-0 flex-1 rounded-none border-0 px-0 text-base text-foreground focus-visible:ring-0"
      />
    </Label>
  )
}
