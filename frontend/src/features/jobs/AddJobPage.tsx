import { Link, useSearchParams } from 'react-router'

import { SEARCH_ICON } from '@/components/Icon'
import { LoadError } from '@/components/LoadError'
import { StatePanel } from '@/components/StatePanel'
import { Button } from '@/components/ui/button'
import { apiPost } from '@/lib/api'
import type { Draft } from '@/lib/draft'
import { fillIn } from '@/lib/formValues'
import { useApiGet } from '@/lib/useApiGet'
import { useDraftPage } from '@/lib/useDraftPage'

import { JobForm } from './JobForm'
import { JobFormLoading } from './JobPlaceholders'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  const { formId, draftId, showDraft } = useDraftPage()
  return <NewJob key={formId} formId={formId} draftId={draftId} onDraftCreated={showDraft} />
}

interface NewJobProps {
  formId: string
  draftId: string | null
  onDraftCreated: (id: number) => void
}

function NewJob({ formId, draftId, onDraftCreated }: NewJobProps) {
  // The dashboard passes on a pasted URL, and a company its id.
  const [searchParams] = useSearchParams()
  const { data: draft, error, retry } = useApiGet<Draft>(draftId && `/api/drafts/${encodeURIComponent(draftId)}`)

  if (error && error.status !== 404 && error.status !== 400) return <LoadError error={error} onRetry={retry} />
  if (error || (draft && draft.kind !== 'JOB')) return <DraftNotFound />
  if (draftId && !draft) return <JobFormLoading />

  return (
    <JobForm
      initialValues={
        draft
          ? fillIn(EMPTY_JOB, draft.content)
          : { ...EMPTY_JOB, jobUrl: searchParams.get('url') ?? '', companyId: searchParams.get('companyId') ?? '' }
      }
      draft={{ kind: 'JOB', saved: draft, formId, onCreated: onDraftCreated }}
      onSave={(request, id) => apiPost<Job>(id === undefined ? '/api/jobs' : `/api/jobs?draftId=${id}`, request)}
    />
  )
}

function DraftNotFound() {
  return (
    <StatePanel
      icon={SEARCH_ICON}
      title="임시 저장한 공고를 찾을 수 없습니다"
      description="이미 저장했거나 삭제했을 수 있습니다."
      actions={
        <Button asChild>
          <Link to="/jobs?drafts=true">임시 저장 목록 보기</Link>
        </Button>
      }
    />
  )
}
