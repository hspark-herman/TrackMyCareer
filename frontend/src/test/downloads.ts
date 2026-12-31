import { vi } from 'vitest'

/** Collects the names of the files that the page downloads, since jsdom has neither object URLs nor downloads. */
export function recordDownloads(): string[] {
  const names: string[] = []
  URL.createObjectURL = vi.fn(() => 'blob:download')
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    names.push(this.download)
  })
  return names
}
