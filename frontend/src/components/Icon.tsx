import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** A line icon drawn from one path. It is decoration, so the text next to it has to say what it means. */
export function Icon({ path, className, ...props }: ComponentProps<'svg'> & { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <path d={path} />
    </svg>
  )
}

export const PLUS_ICON = 'M12 5v14M5 12h14'
export const COMPANY_ICON = 'M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2'
export const INTERVIEW_ICON = 'M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1'
export const CLOCK_ICON = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2'
export const CALENDAR_ICON = 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5'
export const DOWNLOAD_ICON = 'M12 4v11M7 11l5 5 5-5M5 20h14'
export const RETRY_ICON = 'M20 11a8 8 0 0 0-14.5-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 4L20 15M20 20v-5h-5'
export const SEARCH_ICON = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5'
export const WARNING_ICON = 'M12 4L2.5 20h19zM12 10v4M12 17v.5'
export const PEN_ICON = 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4'
export const ARCHIVE_ICON = 'M3 4h18v5H3zM5 9v11h14V9M10 13h4'
export const UNARCHIVE_ICON = 'M3 4h18v5H3zM5 9v11h14V9M12 17v-5M9.5 14l2.5-2.5 2.5 2.5'
