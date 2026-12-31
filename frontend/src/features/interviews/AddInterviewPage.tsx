import { useSearchParams } from 'react-router'

import { JobLoadError } from '@/features/jobs/JobLoadError'
import { JobFormLoading } from '@/features/jobs/JobPlaceholders'
import type { Job } from '@/features/jobs/types'
import { useApiGet } from '@/lib/useApiGet'

import { InterviewForm } from './InterviewForm'

export function AddInterviewPage() {
  // A job passes on its id, so that it is already chosen.
  const [searchParams] = useSearchParams()
  const jobId = searchParams.get('jobId')
  const { data: job, error, retry } = useApiGet<Job>(jobId && `/api/jobs/${encodeURIComponent(jobId)}`)

  if (error) return <JobLoadError error={error} onRetry={retry} />
  if (jobId && !job) return <JobFormLoading />

  return <InterviewForm key={jobId} job={job} />
}
