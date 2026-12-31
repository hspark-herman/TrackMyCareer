import { createContext, useContext } from 'react'

import type { ApiError } from './api'
import { DEFAULT_SETTINGS, type Settings } from './settings'

interface SettingsState {
  /** The defaults until the settings are loaded, and while they cannot be. */
  settings: Settings
  /** Whether it is not known yet what is set. Only what cannot change afterwards has to wait for it. */
  isPending: boolean
  error?: ApiError
  reload: () => void
  /** Shows the change at once, and takes it back with a message if saving fails. Returns whether it was saved. */
  save: (change: Partial<Settings>) => Promise<boolean>
}

export const SettingsContext = createContext<SettingsState>({
  settings: DEFAULT_SETTINGS,
  isPending: false,
  reload: () => {},
  save: () => Promise.resolve(false),
})

/** The settings of the app, which `SettingsProvider` loads once for all pages. */
export const useSettings = () => useContext(SettingsContext)
