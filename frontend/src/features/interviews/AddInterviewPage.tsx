import { useSearchParams } from 'react-router'

import { DraftGate } from '@/components/DraftGate'
import { JobLoadError } from '@/features/jobs/JobLoadError'
import { JobFormLoading } from '@/features/jobs/JobPlaceholders'
import type { Job } from '@/features/jobs/types'
import { useApiGet } from '@/lib/useApiGet'
import { useDraftPage } from '@/lib/useDraftPage'

import { InterviewForm } from './InterviewForm'

export function AddInterviewPage() {
  const { formId, draftId, showDraft } = useDraftPage('jobId')
  // A job passes on its id, so that it is already chosen.
  const [searchParams] = useSearchParams()
  const jobId = searchParams.get('jobId')
  const { data: job, error, retry } = useApiGet<Job>(jobId && `/api/jobs/${encodeURIComponent(jobId)}`)

  if (error) return <JobLoadError error={error} onRetry={retry} />
  // The job of the previous address is still there while the next one loads.
  if (jobId && String(job?.id) !== jobId) return <JobFormLoading />

  return (
    <DraftGate
      key={formId}
      draftId={draftId}
      kind="INTERVIEW"
      loading={<JobFormLoading />}
      notFound={{ title: '작성 중인 면접을 찾을 수 없습니다', listPath: '/interviews', listLabel: '면접 보기' }}
    >
      {(draft) => <InterviewForm job={job} draft={{ kind: 'INTERVIEW', saved: draft, formId, onCreated: showDraft }} />}
    </DraftGate>
  )
}
