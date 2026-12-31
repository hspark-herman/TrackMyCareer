import { useParams } from 'react-router'

import { apiPut } from '@/lib/api'
import { useApiGet } from '@/lib/useApiGet'

import { JobForm } from './JobForm'
import { JobLoadError } from './JobLoadError'
import { JobFormLoading } from './JobPlaceholders'
import { toFormValues } from './jobFormValues'
import type { Job } from './types'

export function EditJobPage() {
  const { id } = useParams()
  const { data: job, error, retry } = useApiGet<Job>(`/api/jobs/${id}`)

  if (error) return <JobLoadError error={error} onRetry={retry} />
  if (!job) return <JobFormLoading />

  return (
    <JobForm
      key={job.id}
      job={job}
      initialValues={toFormValues(job)}
      onSave={(request) => apiPut<Job>(`/api/jobs/${job.id}`, request)}
    />
  )
}
