import { useSearchParams } from 'react-router'

import { DraftGate } from '@/components/DraftGate'
import { apiPost } from '@/lib/api'
import { fillIn } from '@/lib/formValues'
import { useDraftPage } from '@/lib/useDraftPage'
import { useSettings } from '@/lib/useSettings'

import { JobForm } from './JobForm'
import { JobFormLoading } from './JobPlaceholders'
import { EMPTY_JOB } from './jobFormValues'
import type { Job } from './types'

export function AddJobPage() {
  const { formId, draftId, showDraft } = useDraftPage()
  // The dashboard passes on a pasted URL, and a company its id.
  const [searchParams] = useSearchParams()
  const { settings, isPending } = useSettings()

  // They fill in the form.
  if (isPending) return <JobFormLoading />

  return (
    <DraftGate
      key={formId}
      draftId={draftId}
      kind="JOB"
      loading={<JobFormLoading />}
      notFound={{
        title: '임시 저장한 공고를 찾을 수 없습니다',
        listPath: '/jobs?drafts=true',
        listLabel: '임시 저장 목록 보기',
      }}
    >
      {(draft) => (
        <JobForm
          initialValues={
            draft
              ? fillIn(EMPTY_JOB, draft.content)
              : {
                  ...EMPTY_JOB,
                  jobUrl: searchParams.get('url') ?? '',
                  companyId: searchParams.get('companyId') ?? '',
                  resumeVersion: settings.resumeVersion ?? '',
                  salaryCurrency: settings.salaryCurrency,
                }
          }
          draft={{ kind: 'JOB', saved: draft, formId, onCreated: showDraft }}
          onSave={(request, id) => apiPost<Job>(id === undefined ? '/api/jobs' : `/api/jobs?draftId=${id}`, request)}
        />
      )}
    </DraftGate>
  )
}
