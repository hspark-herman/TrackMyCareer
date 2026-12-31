import { useNavigate, useParams } from 'react-router'

import { ErrorNotice } from '@/components/ErrorNotice'
import { apiPut } from '@/lib/api'
import { useApiGet } from '@/lib/useApiGet'

import { JobForm } from './JobForm'
import { toFormValues } from './jobFormValues'
import type { Job } from './types'

export function EditJobPage() {
  const { id } = useParams()
  const navigate = useNavigate()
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
      title="공고 수정"
      initialValues={toFormValues(job)}
      jobId={job.id}
      salaryText={job.salaryRange}
      cancelTo={`/jobs/${job.id}`}
      onSave={async (request) => {
        await apiPut(`/api/jobs/${job.id}`, request)
        await navigate(`/jobs/${job.id}`, { replace: true })
      }}
    />
  )
}
