import { useSearchParams } from 'react-router'

import { apiPost } from '@/lib/api'

import { JobForm } from './JobForm'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  // The dashboard passes on a pasted URL, and a company its id.
  const [searchParams] = useSearchParams()

  return (
    <JobForm
      initialValues={{ ...EMPTY_JOB, jobUrl: searchParams.get('url') ?? '', companyId: searchParams.get('companyId') ?? '' }}
      onSave={(request) => apiPost<Job>('/api/jobs', request)}
    />
  )
}
