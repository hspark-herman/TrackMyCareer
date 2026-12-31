import type { Reminder } from './reminders'

const KEY = 'shownReminders'

/** Longer than any reminder stays due, so that a forgotten one cannot come back. */
const KEPT_MS = 2 * 24 * 60 * 60 * 1000

/** When each reminder was shown, by its key. Every tab of the browser reads the same ones. */
type Shown = Record<string, number>

/** Those of this tab, for when the browser cannot keep them. */
let shownHere: Shown = {}

export function isShown({ key }: Reminder): boolean {
  return key in read()
}

/** Also for a reminder whose time had passed already when the entry was saved. It would say nothing new. */
export function rememberShown(reminder?: Reminder) {
  if (!reminder) return
  const now = Date.now()
  const recent = Object.entries(read()).filter(([, shownAt]) => now - shownAt < KEPT_MS)
  shownHere = { ...Object.fromEntries(recent), [reminder.key]: now }
  try {
    localStorage.setItem(KEY, JSON.stringify(shownHere))
  } catch {
    // Then another tab may remind again.
  }
}

function read(): Shown {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return kept && typeof kept === 'object' ? { ...shownHere, ...(kept as Shown) } : shownHere
  } catch {
    return shownHere
  }
}
