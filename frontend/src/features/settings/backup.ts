import { apiDownload } from '@/lib/api'

/** How many entries there are, with archived jobs. */
export interface BackupSummary {
  jobs: number
  companies: number
  interviews: number
  notes: number
}

/** A file that was chosen to restore from. */
export interface ChosenBackup {
  /** The file as it is, because the server checks and reads it. */
  text: string
  createdAt: string
  summary: BackupSummary
}

const LAST_BACKUP_KEY = 'lastBackupAt'

/** Remembered in this browser only. */
export function getLastBackupAt(): string | null {
  return localStorage.getItem(LAST_BACKUP_KEY)
}

/** Saves a backup file through the browser and returns the time. */
export async function downloadBackup(): Promise<string> {
  const { blob, fileName } = await apiDownload('/api/backup')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName ?? 'track-my-career.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
  const now = new Date().toISOString()
  localStorage.setItem(LAST_BACKUP_KEY, now)
  return now
}

/** Reads only what the confirmation shows. Returns null for a file that has none of it. */
export async function readBackup(file: File): Promise<ChosenBackup | null> {
  const text = await file.text()
  try {
    const { createdAt, tables } = JSON.parse(text)
    const summary = {
      jobs: tables.jobs.length,
      companies: tables.company.length,
      interviews: tables.interviews.length,
      notes: tables.notes.length,
    }
    if (Number.isNaN(Date.parse(createdAt))) return null
    return { text, createdAt, summary }
  } catch {
    return null
  }
}
