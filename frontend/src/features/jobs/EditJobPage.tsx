import { useParams } from 'react-router'

import { ErrorNotice } from '@/components/ErrorNotice'
import { apiPut } from '@/lib/api'
import { useApiGet } from '@/lib/useApiGet'

import { JobForm } from './JobForm'
import { toFormValues } from './jobFormValues'
import type { Job } from './types'

export function EditJobPage() {
  const { id } = useParams()
  const { data: job, error, retry } = useApiGet<Job>(`/api/jobs/${id}`)

  if (error) return <ErrorNotice message={error} onRetry={retry} />
  if (!job) {
    return (
      <p role="status" className="text-muted-foreground">
        공고를 불러오는 중입니다.
      </p>
    )
  }

  return (
    <JobForm
      key={job.id}
      job={job}
      initialValues={toFormValues(job)}
      onSave={(request) => apiPut<Job>(`/api/jobs/${job.id}`, request)}
    />
  )
}
