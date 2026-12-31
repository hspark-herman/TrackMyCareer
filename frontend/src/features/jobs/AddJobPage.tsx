import { useSearchParams } from 'react-router'

import { apiPost } from '@/lib/api'

import { JobForm } from './JobForm'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  // The dashboard passes on a pasted URL.
  const [searchParams] = useSearchParams()

  return (
    <JobForm
      initialValues={{ ...EMPTY_JOB, jobUrl: searchParams.get('url') ?? '' }}
      onSave={(request) => apiPost<Job>('/api/jobs', request)}
    />
  )
}
