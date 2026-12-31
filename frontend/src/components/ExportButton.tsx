import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'

import { Icon } from './Icon'

/** Saves the list of a page as a CSV file. */
export function ExportButton(props: Pick<ComponentProps<typeof Button>, 'disabled' | 'onClick'>) {
  return (
    <Button variant="outline" className="px-3.5" {...props}>
      <Icon path="M12 4v11M7 11l5 5 5-5M4 20h16" />
      내보내기
    </Button>
  )
}
