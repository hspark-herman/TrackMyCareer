import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

import type { Company, CompanySummary } from '@/features/companies/types'
import { NO_REMINDERS, type Interview, type InterviewRequest } from '@/features/interviews/types'
import { APPLICATION_STATUSES, type Job, type JobRequest, type JobSummary } from '@/features/jobs/types'
import type { Note } from '@/features/notes/types'
import { parseDate } from '@/lib/date'
import type { Draft, DraftKind } from '@/lib/draft'
import { DEFAULT_SETTINGS, type Settings } from '@/lib/settings'

import { dateTime, day, timestamp } from './time'

interface RecordedRequest {
  method: string
  path: string
  query: URLSearchParams
  body: unknown
}

/** Interviews are stored without what the API adds from their job. */
type StoredInterview = Omit<Interview, 'jobTitle' | 'companyName' | 'team'>

/** Notes, too. */
type StoredNote = Omit<Note, 'jobTitle' | 'companyName'>

/** The last change to the company itself is not in any response. */
type StoredCompany = Company & { createdAt: string; updatedAt: string }

/** What the fake server has stored. Tests fill it before they render the app. */
export const db = {
  companies: [] as StoredCompany[],
  jobs: [] as Job[],
  interviews: [] as StoredInterview[],
  notes: [] as StoredNote[],
  drafts: [] as Draft[],
  settings: DEFAULT_SETTINGS,
}

/** Every request since the test began. */
export const requests: RecordedRequest[] = []

let nextId = 1000

export function resetFakeApi() {
  db.companies = []
  db.jobs = []
  db.interviews = []
  db.notes = []
  db.drafts = []
  db.settings = DEFAULT_SETTINGS
  requests.length = 0
}

export function requestsTo(method: string, path: string): RecordedRequest[] {
  return requests.filter((request) => request.method === method && request.path === path)
}

export function addCompany(
  companyName: string,
  about: string | null = null,
  industry: string | null = null,
  createdAt = timestamp(-40),
): StoredCompany {
  const company = { id: nextId++, companyName, industry, about, createdAt, updatedAt: createdAt }
  db.companies.push(company)
  return company
}

export function addJob(values: Partial<Job> = {}): Job {
  const job: Job = {
    id: nextId++,
    company: values.company ?? db.companies[0] ?? addCompany('도담페이'),
    jobTitle: '백엔드 개발자',
    team: null,
    jobDescription: null,
    jobUrl: null,
    appliedStatus: 'SAVED',
    appliedDate: null,
    firstResponseDate: null,
    deadline: null,
    coverLetter: null,
    resumeVersion: null,
    source: null,
    location: null,
    workType: null,
    salaryCurrency: null,
    salaryMin: null,
    salaryMax: null,
    salaryRange: null,
    expired: false,
    archivedAt: null,
    createdAt: timestamp(-7),
    ...values,
  }
  db.jobs.push(job)
  return job
}

export function addInterview(job: Job, interviewAt: string, values: Partial<StoredInterview> = {}): StoredInterview {
  const interview: StoredInterview = {
    id: nextId++,
    jobId: job.id,
    interviewAt,
    enteredAt: interviewAt,
    timeZone: 'Asia/Seoul',
    durationMinutes: 60,
    title: '면접',
    type: 'TECHNICAL',
    stage: null,
    stageTotal: null,
    format: 'VIDEO',
    place: null,
    prepNote: null,
    review: null,
    result: null,
    resultDate: null,
    interviewers: [],
    reminders: NO_REMINDERS,
    ...values,
  }
  db.interviews.push(interview)
  return interview
}

/** Hours that a time in these zones is behind Seoul in winter. */
const HOURS_BEHIND: Record<string, number> = { 'Asia/Seoul': 0, 'Asia/Singapore': 1, 'Europe/London': 9 }

function toLocalTime(enteredAt: string, timeZone: string): string {
  const [date, time] = enteredAt.split('T')
  const [hours, minutes] = time.split(':').map(Number)
  const total = hours + HOURS_BEHIND[timeZone]
  const days = Math.round((parseDate(date).getTime() - parseDate(day(0)).getTime()) / 86_400_000)
  return dateTime(days + Math.floor(total / 24), `${String(total % 24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`)
}

function saveInterview(request: InterviewRequest) {
  const { rejectJob, ...values } = request
  if (rejectJob) db.jobs.find((job) => job.id === values.jobId)!.appliedStatus = 'REJECTED'
  return { ...values, interviewAt: toLocalTime(values.enteredAt!, values.timeZone) } as StoredInterview
}

function withJob(interview: StoredInterview): Interview {
  const { jobTitle, company, team } = db.jobs.find(({ id }) => id === interview.jobId)!
  return { ...interview, jobTitle, companyName: company.companyName, team }
}

function withJobName(note: StoredNote): Note {
  const { jobTitle, company } = db.jobs.find(({ id }) => id === note.jobId)!
  return { ...note, jobTitle, companyName: company.companyName }
}

export function addNote(job: Job, note: string, createdAt: string): StoredNote {
  const saved = { id: nextId++, jobId: job.id, note, createdAt }
  db.notes.push(saved)
  return saved
}

export function addDraft(kind: DraftKind, content: object, savedAt = timestamp(0)): Draft {
  const draft = { id: nextId++, kind, content, savedAt }
  db.drafts.push(draft)
  return draft
}

/** A saved job or interview takes the place of its draft. */
function removeDraft(kind: DraftKind, url: string) {
  const id = Number(new URL(url).searchParams.get('draftId'))
  db.drafts = db.drafts.filter((draft) => draft.id !== id || draft.kind !== kind)
}

/** What GET /api/backup returns now. The rows are simplified: the page only counts them. */
export function backupFile() {
  const { companies: company, jobs, interviews, notes, drafts, settings } = structuredClone(db)
  return {
    format: 'track-my-career-backup',
    formatVersion: 1,
    schemaVersion: '2',
    createdAt: new Date().toISOString(),
    tables: { company, jobs, interviews, notes, drafts, settings: [settings] },
  }
}

/** An error in the shape that GlobalExceptionHandler sends. */
export function problem(status: number, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json({ status, detail, errors }, { status })
}

/** Adds the figures about the jobs, more simply than the server. The salary is that of the first job with one. */
function summarize({ updatedAt, ...company }: StoredCompany): CompanySummary {
  const all = db.jobs.filter((job) => job.company.id === company.id)
  const current = all.filter((job) => !job.archivedAt)
  const answered = all.filter((job) => job.appliedDate && job.firstResponseDate)
  const paid = all.find((job) => job.salaryCurrency)
  const deadlines = current.flatMap(({ appliedStatus, deadline }) =>
    appliedStatus === 'SAVED' && deadline && new Date(deadline) >= new Date() ? [deadline] : [],
  )
  const activities = [updatedAt, ...all.map(({ createdAt }) => createdAt)]
  return {
    ...company,
    jobCount: all.length,
    statusCounts: Object.fromEntries(
      APPLICATION_STATUSES.map((status) => [status, current.filter((job) => job.appliedStatus === status).length]).filter(
        ([, count]) => count,
      ),
    ),
    salaryCurrency: paid?.salaryCurrency ?? null,
    salaryMin: paid?.salaryMin ?? null,
    salaryMax: paid?.salaryMax ?? null,
    nearestDeadline: deadlines.sort()[0] ?? null,
    lastActivityAt: activities.sort()[activities.length - 1],
    responseCount: answered.length,
    responseDays: answered.reduce(
      (sum, job) => sum + (parseDate(job.firstResponseDate!).getTime() - parseDate(job.appliedDate!).getTime()) / 86_400_000,
      0,
    ),
  }
}

const notFound = () => problem(404, '찾을 수 없습니다.')
/** Only the first line, because the pages never read the file. */
const csvFile = (content: string, rowCount: number) =>
  new HttpResponse('\uFEFF제목\r\n', {
    headers: {
      'Content-Type': 'text/csv;charset=UTF-8',
      'Content-Disposition': `attachment; filename="track-my-career-${content}-${day(0)}-1000.csv"`,
      'X-Row-Count': String(rowCount),
    },
  })
const noContent = () => new HttpResponse(null, { status: 204 })

function toSummary(job: Job): JobSummary {
  return { ...job, companyId: job.company.id, companyName: job.company.companyName }
}

/** Archived jobs are only in the archived list. */
function matching(filter: URLSearchParams | null, archived = false): Job[] {
  const text = filter?.get('search')?.toLowerCase() ?? ''
  const isEqual = (name: string, value: unknown) => !filter?.has(name) || filter.get(name) === String(value)
  return db.jobs.filter(
    (job) =>
      (job.archivedAt !== null) === archived &&
      `${job.jobTitle} ${job.company.companyName}`.toLowerCase().includes(text) &&
      isEqual('companyId', job.company.id) &&
      isEqual('source', job.source) &&
      isEqual('workType', job.workType) &&
      (job.location ?? '').toLowerCase().includes(filter?.get('location')?.toLowerCase() ?? '') &&
      isDeadlineIn(filter?.get('deadline'), job.deadline),
  )
}

const DEADLINE_DAYS: Record<string, number> = { TODAY: 0, WITHIN_7_DAYS: 7, WITHIN_30_DAYS: 30 }

function isDeadlineIn(period: string | null | undefined, deadline: string | null): boolean {
  if (!period) return true
  if (!deadline) return period === 'NONE'
  const hasPassed = new Date(deadline) < new Date()
  return period === 'PASSED' ? hasPassed : !hasPassed && deadline < day(DEADLINE_DAYS[period] + 1)
}

/** The jobs that are not archived, of one company or of all. */
function activeJobIds(companyId: string | null): number[] {
  return matching(null).flatMap(({ id, company }) => (companyId && company.id !== Number(companyId) ? [] : [id]))
}

function byDeadline(direction: 1 | -1) {
  return (a: Job, b: Job) => {
    if (!a.deadline || !b.deadline) return a.deadline ? -1 : b.deadline ? 1 : 0
    return direction * a.deadline.localeCompare(b.deadline)
  }
}

function byArchivedAt(direction: 1 | -1) {
  return (a: Job, b: Job) => direction * a.archivedAt!.localeCompare(b.archivedAt!)
}

function fromRequest({ companyId, ...values }: JobRequest) {
  return { ...values, company: db.companies.find((company) => company.id === companyId)! }
}

export const server = setupServer(
  // Records the request and then falls through to the handler below that answers it.
  http.all('/api/*', async ({ request }) => {
    const { pathname, searchParams } = new URL(request.url)
    const text = await request.clone().text()
    requests.push({
      method: request.method,
      path: pathname,
      query: searchParams,
      body: text ? JSON.parse(text) : null,
    })
  }),

  http.get('/api/dashboard', () => {
    const active = matching(null)
    const count = (status: string) => active.filter((job) => job.appliedStatus === status).length
    const upcoming = active
      .filter(({ appliedStatus, deadline }) => appliedStatus === 'SAVED' && deadline && new Date(deadline) >= new Date() && deadline < day(8))
      .sort(byDeadline(1))
    return HttpResponse.json({
      totalJobs: db.jobs.length,
      totalApplied: db.jobs.filter((job) => job.appliedDate).length,
      interviews: count('INTERVIEWING'),
      offers: count('OFFER'),
      rejected: count('REJECTED'),
      deadlinesComingSoon: upcoming.length,
      upcomingDeadlines: upcoming.map(toSummary),
      upcomingInterviews: db.interviews.flatMap(({ id, jobId, interviewAt, title, reminders }) => {
        const job = active.find((other) => other.id === jobId)
        if (!job || new Date(interviewAt) < new Date()) return []
        const { jobTitle, company, jobDescription } = job
        const { companyName } = company
        return { id, interviewAt, title, jobId, jobTitle, companyName, jobDescriptionStart: jobDescription, reminders }
      }).sort((a, b) => a.interviewAt.localeCompare(b.interviewAt)),
    })
  }),

  http.get('/api/backup', () =>
    HttpResponse.json(backupFile(), {
      headers: { 'Content-Disposition': `attachment; filename="track-my-career-${day(0)}-0900.json"` },
    }),
  ),
  http.get('/api/backup/summary', () =>
    HttpResponse.json({
      jobs: db.jobs.length,
      companies: db.companies.length,
      interviews: db.interviews.length,
      notes: db.notes.length,
    }),
  ),
  http.post('/api/backup/restore', async ({ request }) => {
    const { company, settings, ...rest } = ((await request.json()) as ReturnType<typeof backupFile>).tables
    Object.assign(db, { companies: company, settings: settings[0], ...rest })
    return noContent()
  }),

  http.delete('/api/data', ({ request }) => {
    if (new URL(request.url).searchParams.get('confirmation') !== '모두 삭제') return problem(400, '확인 문구가 다릅니다.')
    Object.assign(db, { companies: [], jobs: [], interviews: [], notes: [], drafts: [] })
    return noContent()
  }),

  http.get('/api/settings', () => HttpResponse.json(db.settings)),
  http.put('/api/settings', async ({ request }) => {
    db.settings = (await request.json()) as Settings
    return HttpResponse.json(db.settings)
  }),

  http.get('/api/companies', () =>
    HttpResponse.json(db.companies.map(summarize).sort((a, b) => a.companyName.localeCompare(b.companyName, 'ko'))),
  ),
  http.get('/api/companies/export', ({ request }) => {
    const ids = new URL(request.url).searchParams.get('ids')!.split(',').map(Number)
    return csvFile('companies', db.companies.filter(({ id }) => ids.includes(id)).length)
  }),
  http.get('/api/companies/:id', ({ params }) => {
    const company = db.companies.find(({ id }) => id === Number(params.id))
    return company ? HttpResponse.json(summarize(company)) : notFound()
  }),
  http.get('/api/companies/:id/jobs', ({ params }) => {
    const jobs = db.jobs.filter(({ company }) => company.id === Number(params.id)).map(toSummary)
    return HttpResponse.json([...jobs.filter((job) => !job.archivedAt), ...jobs.filter((job) => job.archivedAt)])
  }),
  http.put('/api/companies/:id', async ({ params, request }) => {
    const company = db.companies.find(({ id }) => id === Number(params.id))
    if (!company) return notFound()
    return HttpResponse.json(Object.assign(company, await request.json(), { updatedAt: new Date().toISOString() }))
  }),
  http.delete('/api/companies/:id', ({ params }) => {
    db.companies = db.companies.filter(({ id }) => id !== Number(params.id))
    return noContent()
  }),
  http.post('/api/companies', async ({ request }) => {
    const { companyName, industry, about } = (await request.json()) as Omit<Company, 'id'>
    return HttpResponse.json(addCompany(companyName.trim(), about, industry, new Date().toISOString()), { status: 201 })
  }),

  http.get('/api/jobs/status-counts', ({ request }) => {
    const filter = new URL(request.url).searchParams
    const jobs = matching(filter)
    const counts = APPLICATION_STATUSES.map((status) => [
      status,
      jobs.filter((job) => job.appliedStatus === status).length,
    ])
    return HttpResponse.json({ total: jobs.length, counts: Object.fromEntries(counts), archived: matching(filter, true).length })
  }),
  http.get('/api/jobs/export', ({ request }) => {
    const query = new URL(request.url).searchParams
    const status = query.get('status')
    const jobs = matching(query, query.get('archived') === 'true')
    return csvFile('jobs', jobs.filter((job) => !status || job.appliedStatus === status).length)
  }),
  http.get('/api/jobs/export/all', () => csvFile('jobs', db.jobs.length)),
  http.get('/api/jobs/sources', () =>
    HttpResponse.json([...new Set(db.jobs.flatMap(({ source }) => source ?? []))].sort()),
  ),
  http.get('/api/jobs/options', () => HttpResponse.json(matching(null).map(toSummary))),
  http.get('/api/jobs/duplicates', ({ request }) => {
    const url = new URL(request.url).searchParams.get('url')
    return HttpResponse.json(db.jobs.filter((job) => job.jobUrl === url).map(toSummary))
  }),
  http.get('/api/jobs', ({ request }) => {
    const query = new URL(request.url).searchParams
    const page = Number(query.get('page'))
    const size = Number(query.get('size'))
    const status = query.get('status')
    const jobs = matching(query, query.get('archived') === 'true')
      .filter((job) => !status || job.appliedStatus === status)
      .sort(
        query.get('sort')?.startsWith('archivedAt')
          ? byArchivedAt(query.get('sort') === 'archivedAt,desc' ? -1 : 1)
          : byDeadline(query.get('sort') === 'deadline,desc' ? -1 : 1),
      )
    return HttpResponse.json({
      content: jobs.slice(page * size, (page + 1) * size).map(toSummary),
      page,
      size,
      totalElements: jobs.length,
      totalPages: Math.ceil(jobs.length / size),
    })
  }),
  http.post('/api/jobs', async ({ request }) => {
    removeDraft('JOB', request.url)
    return HttpResponse.json(addJob(fromRequest((await request.json()) as JobRequest)), { status: 201 })
  }),
  http.get('/api/jobs/:id', ({ params }) => {
    if (!/^\d+$/.test(String(params.id))) return problem(400, '잘못된 요청입니다.')
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    return job ? HttpResponse.json(job) : problem(404, `공고(id: ${params.id})를 찾을 수 없습니다.`)
  }),
  http.put('/api/jobs/:id', async ({ params, request }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    if (!job) return notFound()
    return HttpResponse.json(Object.assign(job, fromRequest((await request.json()) as JobRequest)))
  }),
  http.put('/api/jobs/:id/status', async ({ params, request }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    return job ? HttpResponse.json(Object.assign(job, await request.json())) : notFound()
  }),
  http.put('/api/jobs/:id/archive', async ({ params, request }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    const body = (await request.json()) as { archivedAt: string } | null
    return job ? HttpResponse.json(Object.assign(job, { archivedAt: body?.archivedAt ?? timestamp(0) })) : notFound()
  }),
  http.delete('/api/jobs/:id/archive', ({ params }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    return job ? HttpResponse.json(Object.assign(job, { archivedAt: null })) : notFound()
  }),
  http.delete('/api/jobs/:id', ({ params }) => {
    db.jobs = db.jobs.filter(({ id }) => id !== Number(params.id))
    return noContent()
  }),

  http.get('/api/interviews', ({ request }) => {
    const query = new URL(request.url).searchParams
    const jobId = query.get('jobId')
    const active = activeJobIds(query.get('companyId'))
    const interviews = db.interviews.filter((interview) =>
      jobId ? interview.jobId === Number(jobId) : active.includes(interview.jobId),
    )
    return HttpResponse.json(interviews.map(withJob).sort((a, b) => a.interviewAt.localeCompare(b.interviewAt)))
  }),
  http.get('/api/interviews/overlaps', ({ request }) => {
    const query = new URL(request.url).searchParams
    const interviewAt = toLocalTime(query.get('enteredAt')!, query.get('timeZone')!)
    const start = new Date(interviewAt).getTime()
    const end = start + Number(query.get('durationMinutes')) * 60_000
    const overlaps = db.interviews.flatMap((other) => {
      const otherStart = new Date(other.interviewAt).getTime()
      const job = db.jobs.find(({ id }) => id === other.jobId)!
      const isOverlapping = otherStart < end && start < otherStart + other.durationMinutes * 60_000
      if (!isOverlapping || String(other.id) === query.get('excludeId')) return []
      return [{ ...other, companyName: job.company.companyName }]
    })
    return HttpResponse.json({ interviewAt, overlaps })
  }),
  http.get('/api/interviews/calendar', () =>
    new HttpResponse('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', {
      headers: {
        'Content-Type': 'text/calendar;charset=UTF-8',
        'Content-Disposition': `attachment; filename="track-my-career-interviews-${day(0)}-1000.ics"`,
        'X-Row-Count': String(db.interviews.filter(({ interviewAt }) => new Date(interviewAt) >= new Date()).length),
      },
    }),
  ),
  http.get('/api/interviews/:id', ({ params }) => {
    const interview = db.interviews.find(({ id }) => id === Number(params.id))
    return interview ? HttpResponse.json(withJob(interview)) : notFound()
  }),
  http.post('/api/interviews', async ({ request }) => {
    const interview = { ...saveInterview((await request.json()) as InterviewRequest), id: nextId++ }
    db.interviews.push(interview)
    removeDraft('INTERVIEW', request.url)
    return HttpResponse.json(withJob(interview), { status: 201 })
  }),
  http.put('/api/interviews/:id', async ({ params, request }) => {
    const interview = db.interviews.find(({ id }) => id === Number(params.id))
    if (!interview) return notFound()
    return HttpResponse.json(withJob(Object.assign(interview, saveInterview((await request.json()) as InterviewRequest))))
  }),
  http.delete('/api/interviews/:id', ({ params }) => {
    db.interviews = db.interviews.filter(({ id }) => id !== Number(params.id))
    return noContent()
  }),

  http.get('/api/drafts', ({ request }) => {
    const kind = new URL(request.url).searchParams.get('kind')
    const drafts = db.drafts.filter((draft) => draft.kind === kind)
    return HttpResponse.json(drafts.sort((a, b) => b.savedAt.localeCompare(a.savedAt)))
  }),
  http.get('/api/drafts/:id', ({ params }) => {
    if (!/^\d+$/.test(String(params.id))) return problem(400, '잘못된 요청입니다.')
    const draft = db.drafts.find(({ id }) => id === Number(params.id))
    return draft ? HttpResponse.json(draft) : notFound()
  }),
  http.post('/api/drafts', async ({ request }) => {
    const { kind, content, savedAt } = (await request.json()) as Draft
    return HttpResponse.json(addDraft(kind, content, savedAt ?? new Date().toISOString()), { status: 201 })
  }),
  http.put('/api/drafts/:id', async ({ params, request }) => {
    const draft = db.drafts.find(({ id }) => id === Number(params.id))
    if (!draft) return notFound()
    return HttpResponse.json(Object.assign(draft, await request.json(), { savedAt: new Date().toISOString() }))
  }),
  http.delete('/api/drafts/:id', ({ params }) => {
    const draft = db.drafts.find(({ id }) => id === Number(params.id))
    if (!draft) return notFound()
    db.drafts = db.drafts.filter((other) => other !== draft)
    return noContent()
  }),

  http.get('/api/notes', ({ request }) => {
    const query = new URL(request.url).searchParams
    const jobs = query.has('jobId') ? [Number(query.get('jobId'))] : activeJobIds(query.get('companyId'))
    const notes = db.notes.filter((note) => jobs.includes(note.jobId))
    return HttpResponse.json(notes.map(withJobName).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }),
  http.post('/api/notes', async ({ request }) => {
    const { jobId, note } = (await request.json()) as { jobId: number; note: string }
    const saved = { id: nextId++, jobId, note, createdAt: new Date().toISOString() }
    db.notes.push(saved)
    return HttpResponse.json(withJobName(saved), { status: 201 })
  }),
  http.put('/api/notes/:id', async ({ params, request }) => {
    const note = db.notes.find(({ id }) => id === Number(params.id))
    return note ? HttpResponse.json(withJobName(Object.assign(note, await request.json()))) : notFound()
  }),
  http.delete('/api/notes/:id', ({ params }) => {
    const note = db.notes.find(({ id }) => id === Number(params.id))
    if (!note) return notFound()
    db.notes = db.notes.filter((other) => other !== note)
    return noContent()
  }),
)
