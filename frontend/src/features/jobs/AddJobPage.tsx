import { useNavigate } from 'react-router'

import { apiPost } from '@/lib/api'

import { JobForm } from './JobForm'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  const navigate = useNavigate()

  return (
    <JobForm
      title="공고 추가"
      initialValues={EMPTY_JOB}
      cancelTo="/jobs"
      onSave={async (request) => {
        const job = await apiPost<Job>('/api/jobs', request)
        // Replace the form, so that going back does not open it again.
        await navigate(`/jobs/${job.id}`, { replace: true })
      }}
    />
  )
}
