import { useId, type ReactNode } from 'react'

interface SettingsSectionProps {
  title: string
  description?: string
  children: ReactNode
}

/** A box of the settings page, with its title next to its content. */
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-wrap gap-x-8 gap-y-5 rounded-xl border bg-card p-6 shadow-xs"
    >
      <div className="flex flex-[1_1_160px] flex-col gap-1">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 flex-[5_1_420px] flex-col gap-5">{children}</div>
    </section>
  )
}
