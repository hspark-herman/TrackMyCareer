import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'

import { withObject } from '@/lib/korean'
import type { EditFormState } from '@/lib/useEditForm'
import { cn } from '@/lib/utils'

import { Breadcrumb } from './Breadcrumb'
import { ErrorSummary, KeptStatus, SaveFailure, UnsavedNotice } from './FormNotices'
import { Icon, RETRY_ICON } from './Icon'
import { LeaveDialog } from './LeaveDialog'
import { Button } from './ui/button'

/** A row that reaches the edges of the window, unlike the page around it. */
const FULL_WIDTH_ROW =
  'relative py-3 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-t'

interface EditFormProps<V extends object, S> {
  form: EditFormState<V, S>
  /** What the form is about, such as 공고. */
  noun: string
  /** The name of what is being written, or empty while it has none. */
  name: string
  links: { to: string; label: string }[]
  title: string
  description?: string
  isNew: boolean
  submitLabel: string
  cancelTo: string
  /** The list of drafts, to open after saving one. */
  draftsTo?: string
  onSaved: (saved: S) => void | Promise<void>
  children: ReactNode
}

/** A page with a form: its heading, messages, the save bar, and the question before leaving. */
export function EditForm<V extends object, S>({
  form,
  noun,
  name,
  links,
  title,
  description,
  isNew,
  submitLabel,
  cancelTo,
  draftsTo,
  onSaved,
  children,
}: EditFormProps<V, S>) {
  const { failure, keptAt, savedDraft, draftFailure, blocker } = form
  const shownFailure = failure ?? draftFailure

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const saved = await form.save()
    if (saved) await onSaved(saved)
  }

  async function saveAndLeave() {
    if (await form.save()) blocker.proceed?.()
    else blocker.reset?.()
  }

  return (
    <form
      ref={form.formRef}
      noValidate
      onSubmit={handleSubmit}
      // Keeps a control that gets the focus from ending up behind the save bar.
      className="flex flex-col gap-4 [&_:is(input,textarea,button)]:scroll-mb-32"
    >
      <header className="flex flex-col gap-2">
        <Breadcrumb links={links} current={title} />
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-2xl leading-9 font-semibold tracking-[-0.02em]">{title}</h1>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          <p className={cn('text-[13px] text-muted-foreground', !description && 'self-center')}>
            <span aria-hidden="true" className="text-destructive">
              *
            </span>{' '}
            표시는 필수 항목입니다
          </p>
        </div>
      </header>

      {form.unsaved && (
        <UnsavedNotice
          keptAt={form.unsaved.keptAt}
          onContinue={form.continueUnsaved}
          onDiscard={form.discardUnsaved}
        />
      )}
      <ErrorSummary fields={form.errorFields} />

      {children}

      <div className="sticky bottom-0 z-20 -mb-10">
        {shownFailure && (
          <div className={cn(FULL_WIDTH_ROW, 'before:border-[#ffc9c9] before:bg-[#fef2f2]')}>
            <SaveFailure
              title={failure ? `${withObject(noun)} 저장하지 못했습니다.` : '임시 저장하지 못했습니다.'}
              error={shownFailure}
              keptIn={keptAt ? 'browser' : savedDraft ? 'draft' : null}
            />
          </div>
        )}
        <div
          className={cn(
            FULL_WIDTH_ROW,
            'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 before:bg-background',
            shownFailure ? 'before:border-[#ffc9c9]' : 'before:border-border',
          )}
        >
          <p role="status" className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
            {keptAt ? (
              <KeptStatus label="브라우저에 보관됨" at={keptAt} />
            ) : savedDraft ? (
              <>
                <KeptStatus label={savedDraft.isManual ? '임시 저장했습니다' : '자동 저장됨'} at={savedDraft.savedAt} />
                {savedDraft.isManual && draftsTo && (
                  <Link to={draftsTo} className="font-medium underline underline-offset-4">
                    임시 저장 목록 보기
                  </Link>
                )}
              </>
            ) : form.isChanged ? (
              '저장하지 않은 변경이 있습니다'
            ) : (
              !isNew && (
                <>
                  <Icon path="M5 12.5l4.5 4.5L19 7.5" className="size-3.5" strokeWidth="2.5" />
                  모든 변경이 저장되어 있습니다
                </>
              )
            )}
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to={cancelTo}>취소</Link>
            </Button>
            {form.isDrafting && (
              <Button type="button" variant="outline" disabled={form.isSaving} onClick={() => void form.saveDraft()}>
                임시 저장
              </Button>
            )}
            <Button type="submit" disabled={form.isSaving}>
              {failure && <Icon path={RETRY_ICON} />}
              {failure ? '다시 저장' : submitLabel}
            </Button>
          </div>
        </div>
      </div>

      <LeaveDialog
        isOpen={form.isLeaveAsked}
        noun={noun}
        name={name}
        isSaving={form.isSaving}
        onStay={() => blocker.reset?.()}
        onDiscard={() => {
          form.stopKeeping()
          blocker.proceed?.()
        }}
        onSave={saveAndLeave}
        onClosed={(event) => {
          if (form.focusFirstError()) event.preventDefault()
        }}
      />
    </form>
  )
}

export function FormSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-wrap gap-x-8 gap-y-5 rounded-xl border bg-card p-6 shadow-xs">
      <div className="flex flex-[1_1_160px] flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 flex-[5_1_420px] flex-col gap-5">{children}</div>
    </section>
  )
}

export function FormRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-5">{children}</div>
}
