import { Icon } from '@/components/Icon'
import { OptionSelect } from '@/components/OptionSelect'

interface SortSelectProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}

/** Chooses the order of the list on a page. */
export function SortSelect<T extends string>({ value, onChange, options }: SortSelectProps<T>) {
  return (
    <div className="relative w-[164px]">
      <Icon
        path="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"
        className="pointer-events-none absolute top-2.5 left-3 text-muted-foreground"
      />
      <OptionSelect
        aria-label="정렬 기준"
        className="border-button-border pl-9 font-medium"
        value={value}
        onValueChange={(next) => onChange(next as T)}
        options={options}
        placeholder="정렬 기준"
      />
    </div>
  )
}
