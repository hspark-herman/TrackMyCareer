import { apiDownload } from './api'

/** Saves a file from the API through the browser. */
export async function downloadFile(path: string, fallbackName: string): Promise<{ rowCount: number }> {
  const { blob, fileName, rowCount } = await apiDownload(path)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName ?? fallbackName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
  return { rowCount }
}
