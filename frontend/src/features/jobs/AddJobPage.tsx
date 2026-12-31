import { useNavigate, useSearchParams } from 'react-router'

import { apiPost } from '@/lib/api'

import { JobForm } from './JobForm'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  const navigate = useNavigate()
  // The dashboard passes on a pasted URL.
  const [searchParams] = useSearchParams()

  return (
    <JobForm
      title="신규 공고"
      initialValues={{ ...EMPTY_JOB, jobUrl: searchParams.get('url') ?? '' }}
      cancelTo="/jobs"
      onSave={async (request) => {
        const job = await apiPost<Job>('/api/jobs', request)
        // Replace the form, so that going back does not open it again.
        await navigate(`/jobs/${job.id}`, { replace: true })
      }}
    />
  )
}
