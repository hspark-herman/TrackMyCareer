import { cn } from '@/lib/utils'

import { Icon, PEN_ICON } from './Icon'

const COLORS = [
  'bg-[#ede9fe] text-[#5b21b6]',
  'bg-[#ffedd4] text-[#9f2d00]',
  'bg-[#dbeafe] text-[#193cb8]',
  'bg-[#d0fae5] text-[#006045]',
  'bg-[#ffe4e6] text-[#a50036]',
]

/**
 * The first letter of a job's title. The id picks the color, so a job looks the same on every page. Without a title, as
 * in a draft, it is a gray pen.
 */
export function JobAvatar({ id, title, className }: { id: number; title: string; className?: string }) {
  const letter = Array.from(title.trim())[0]?.toUpperCase()

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-lg text-[15px] font-medium',
        letter ? COLORS[id % COLORS.length] : 'bg-[#f0f0f0] text-[#5c5c5c]',
        className,
      )}
    >
      {letter ?? <Icon path={PEN_ICON} />}
    </span>
  )
}
