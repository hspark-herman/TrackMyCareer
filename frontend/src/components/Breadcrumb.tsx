import { Fragment } from 'react'
import { Link } from 'react-router'

import { Icon } from './Icon'

interface BreadcrumbProps {
  /** The pages above this one, starting with the highest. */
  links: { to: string; label: string }[]
  /** This page. Left out while its name is not loaded. */
  current?: string
}

export function Breadcrumb({ links, current }: BreadcrumbProps) {
  return (
    <nav aria-label="현재 위치" className="flex min-w-0 items-center gap-2">
      {links.map(({ to, label }, index) => (
        <Fragment key={to}>
          {index > 0 && <Separator />}
          <Link to={to} className="truncate text-muted-foreground first:shrink-0 hover:underline">
            {label}
          </Link>
        </Fragment>
      ))}
      {current && (
        <>
          <Separator />
          <span aria-current="page" className="truncate font-medium last:min-w-14">
            {current}
          </span>
        </>
      )}
    </nav>
  )
}

function Separator() {
  return <Icon path="M9 6l6 6-6 6" className="size-3.5 text-muted-foreground" />
}
