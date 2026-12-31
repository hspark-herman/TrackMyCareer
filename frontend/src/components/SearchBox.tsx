import { Icon, SEARCH_ICON } from '@/components/Icon'
import { Input } from '@/components/ui/input'
import { useTypedText } from '@/lib/useTypedText'
import { cn } from '@/lib/utils'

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
  const { value, setValue, apply } = useTypedText({ applied: search, onApply: onSearch, isLive })

  return (
    <form
      role="search"
      className={cn('relative min-w-0 flex-[0_1_280px]', className)}
      onSubmit={(event) => {
        event.preventDefault()
        apply()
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
