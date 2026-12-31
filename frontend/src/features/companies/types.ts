export interface Company {
  id: number
  companyName: string
  industry: string | null
  about: string | null
}

/** A company in the list of all companies. */
export interface CompanySummary extends Company {
  /** Includes archived jobs. */
  jobCount: number
}
