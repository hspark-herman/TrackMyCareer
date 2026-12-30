import { useNavigate } from 'react-router'

import { apiPost } from '@/lib/api'

import { JobForm } from './JobForm'
import { EMPTY_JOB } from './jobFormValues'

export function AddJobPage() {
  const navigate = useNavigate()

  return (
    <JobForm
      title="공고 추가"
      initialValues={EMPTY_JOB}
      cancelTo="/jobs"
      onSave={async (request) => {
        await apiPost('/api/jobs', request)
        await navigate('/jobs')
      }}
    />
  )
}
