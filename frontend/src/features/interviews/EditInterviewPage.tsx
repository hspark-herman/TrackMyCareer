import { Link, useParams } from 'react-router'

import { SEARCH_ICON } from '@/components/Icon'
import { LoadError } from '@/components/LoadError'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import { JobFormLoading } from '@/features/jobs/JobPlaceholders'
import type { Job } from '@/features/jobs/types'
import { useApiGet } from '@/lib/useApiGet'

import { InterviewForm } from './InterviewForm'
import type { Interview } from './types'

export function EditInterviewPage() {
  const { id } = useParams()
  const interview = useApiGet<Interview>(`/api/interviews/${id}`)
  const job = useApiGet<Job>(interview.data ? `/api/jobs/${interview.data.jobId}` : null)

  // The server answers 400 when the id in the address is not a number.
  if (interview.error?.status === 404 || interview.error?.status === 400) {
    return (
      <StatePanel
        icon={SEARCH_ICON}
        title="면접을 찾을 수 없습니다"
        description="삭제되었거나 주소가 잘못되었습니다."
        actions={
          <Button asChild>
            <Link to="/interviews">모든 면접 보기</Link>
          </Button>
        }
      />
    )
  }
  if (interview.error) return <LoadError error={interview.error} onRetry={interview.retry} />
  if (job.error) return <LoadError error={job.error} onRetry={job.retry} />
  if (!interview.data || !job.data) return <JobFormLoading />

  return <InterviewForm key={interview.data.id} interview={interview.data} job={job.data} />
}
