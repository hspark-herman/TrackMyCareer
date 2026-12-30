/** Shared by Dialog and AlertDialog, which look the same. */
export const DIALOG_OVERLAY = 'fixed inset-0 z-50 bg-[rgb(10_10_10/.32)]'

export const DIALOG_CONTENT =
  'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100%-40px)] w-[calc(100%-40px)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 overflow-y-auto rounded-[18px] bg-background p-8 shadow-[0_24px_64px_rgb(0_0_0/.16)] outline-none'

export const DIALOG_HEADER = 'flex flex-col gap-2.5'

export const DIALOG_FOOTER = 'flex justify-end gap-2 pt-1'

export const DIALOG_TITLE = 'text-xl leading-[1.35] font-semibold tracking-[-0.02em]'

export const DIALOG_DESCRIPTION = 'text-[15px] leading-[1.65] text-pretty text-muted-foreground'
