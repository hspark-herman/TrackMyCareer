import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

/**
 * For the page of a form that saves drafts, whose address names the open draft. Every navigation to the page opens
 * another form, except when the form itself puts its new draft in the address. Use `formId` as the key of the form.
 */
export function useDraftPage() {
  const { key, search, state } = useLocation()
  const navigate = useNavigate()
  const open = () => ({ key, formId: crypto.randomUUID() as string, draftId: new URLSearchParams(search).get('draft') })
  const [form, setForm] = useState(open)

  if (form.key !== key) setForm(state?.formId === form.formId ? { ...form, key } : open())

  return {
    formId: form.formId,
    /** The draft to open, as it is in the address. */
    draftId: form.draftId,
    showDraft: (id: number) => void navigate(`?draft=${id}`, { replace: true, state: { formId: form.formId } }),
  }
}
