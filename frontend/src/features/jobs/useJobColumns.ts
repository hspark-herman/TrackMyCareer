import { useState } from 'react'

const KEY = 'hiddenJobColumns'

/** The columns that can be hidden, in their order. The archive shows when a job was archived as its `date`. */
const COLUMNS = ['company', 'status', 'source', 'salary', 'appliedDate', 'date', 'timeLeft'] as const

export type JobColumn = (typeof COLUMNS)[number]

/** The columns of the job list and of the archive, which have no time left. */
export function columnsOf(archived: boolean): { column: JobColumn; label: string }[] {
  const labels: Record<JobColumn, string> = {
    company: '회사',
    status: '상태',
    source: '출처',
    salary: '연봉',
    appliedDate: '지원일',
    date: archived ? '보관일' : '마감일',
    timeLeft: '남은 기간',
  }
  return COLUMNS.filter((column) => !archived || column !== 'timeLeft').map((column) => ({
    column,
    label: labels[column],
  }))
}

/** Which columns are hidden. The browser remembers it. */
export function useJobColumns() {
  const [hidden, setHidden] = useState(readHidden)

  function toggle(column: JobColumn) {
    const next = hidden.includes(column) ? hidden.filter((other) => other !== column) : [...hidden, column]
    setHidden(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }

  return { hidden, toggle }
}

function readHidden(): JobColumn[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(kept) ? COLUMNS.filter((column) => kept.includes(column)) : []
  } catch {
    // It cannot be read, so every column is shown.
    return []
  }
}
