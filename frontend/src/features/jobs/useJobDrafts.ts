import type { CompanySummary } from '@/features/companies/types'
import { draftsPath, type Draft } from '@/lib/draft'
import { fillIn } from '@/lib/formValues'
import { useApiGet } from '@/lib/useApiGet'

import { EMPTY_JOB } from './jobFormValues'

/** A draft with what its row shows. */
export interface JobDraft {
  draft: Draft
  title: string
  /** Empty when none is chosen, or when it was deleted. */
  companyName: string
}

/** Loads the drafts of jobs whose title or company matches the search, last saved first. */
export function useJobDrafts(search: string) {
  const drafts = useApiGet<Draft[]>(draftsPath('JOB'))
  // A draft only has the id of its company.
  const companies = useApiGet<CompanySummary[]>(drafts.data?.length ? '/api/companies' : null)
  const text = search.toLowerCase()

  const isReady = drafts.data && (drafts.data.length === 0 || companies.data)
  const data = isReady
    ? drafts
        .data!.map((draft): JobDraft => {
          const { jobTitle, companyId } = fillIn(EMPTY_JOB, draft.content)
          const company = companies.data?.find(({ id }) => String(id) === companyId)
          return { draft, title: jobTitle.trim(), companyName: company?.companyName ?? '' }
        })
        .filter(({ title, companyName }) => `${title} ${companyName}`.toLowerCase().includes(text))
    : undefined

  return {
    data,
    error: drafts.error ?? companies.error,
    /** Whether there are any, even if none match. */
    hasAny: Boolean(drafts.data?.length),
    isLoading: drafts.isLoading,
    reload: () => {
      drafts.retry()
      companies.retry()
    },
  }
}
