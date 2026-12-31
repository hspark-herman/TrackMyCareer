const KEY = 'isAppOpened'

/** Set when the browser cannot remember it. Then it is only forgotten by reloading. */
let isRememberedHere = false

/** Whether this tab has shown any page of the app before. Reloading keeps it. */
export function isAppOpened(): boolean {
  return isRememberedHere || sessionStorage.getItem(KEY) !== null
}

export function rememberAppOpened() {
  try {
    sessionStorage.setItem(KEY, 'true')
  } catch {
    isRememberedHere = true
  }
}
