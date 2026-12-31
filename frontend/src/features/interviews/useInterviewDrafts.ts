import { draftsPath, type Draft } from '@/lib/draft'
import { fillIn } from '@/lib/formValues'
import { useApiGet } from '@/lib/useApiGet'

import { EMPTY_INTERVIEW, type InterviewFormValues } from './interviewFormValues'
import type { JobOption } from './types'

/** A draft with what its row shows. */
export interface InterviewDraft {
  draft: Draft
  values: InterviewFormValues
  /** Missing when none is chosen, or when it was deleted or archived. */
  job?: JobOption
}

/** Loads the drafts of interviews, last saved first. */
export function useInterviewDrafts() {
  const drafts = useApiGet<Draft[]>(draftsPath('INTERVIEW'))
  // A draft only has the id of its job.
  const jobs = useApiGet<JobOption[]>(drafts.data?.length ? '/api/jobs/options' : null)

  const isReady = drafts.data && (drafts.data.length === 0 || jobs.data)
  const data = isReady
    ? drafts.data!.map((draft): InterviewDraft => {
        const values = fillIn(EMPTY_INTERVIEW, draft.content)
        return { draft, values, job: jobs.data?.find(({ id }) => String(id) === values.jobId) }
      })
    : undefined

  return {
    data,
    error: drafts.error ?? jobs.error,
    reload: () => {
      drafts.retry()
      jobs.retry()
    },
  }
}

export function matchesDraft({ values, job }: InterviewDraft, search: string): boolean {
  return [job?.companyName, job?.jobTitle, values.title].join('\n').toLowerCase().includes(search.toLowerCase())
}

export const draftTitle = ({ values }: InterviewDraft) => values.title.trim() || '제목 없음'
