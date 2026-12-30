import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

import type { Company } from '@/features/companies/types'
import type { Interview } from '@/features/interviews/types'
import { APPLICATION_STATUSES, type Job, type JobRequest, type JobSummary } from '@/features/jobs/types'
import type { Note } from '@/features/notes/types'

import { day } from './time'

interface RecordedRequest {
  method: string
  path: string
  query: URLSearchParams
  body: unknown
}

/** What the fake server has stored. Tests fill it before they render the app. */
export const db = {
  companies: [] as Company[],
  jobs: [] as Job[],
  interviews: [] as Interview[],
  notes: [] as Note[],
}

/** Every request since the test began. */
export const requests: RecordedRequest[] = []

let nextId = 1000

export function resetFakeApi() {
  db.companies = []
  db.jobs = []
  db.interviews = []
  db.notes = []
  requests.length = 0
}

export function requestsTo(method: string, path: string): RecordedRequest[] {
  return requests.filter((request) => request.method === method && request.path === path)
}

export function addCompany(companyName: string, about: string | null = null): Company {
  const company = { id: nextId++, companyName, about }
  db.companies.push(company)
  return company
}

export function addJob(values: Partial<Job> = {}): Job {
  const job: Job = {
    id: nextId++,
    company: values.company ?? db.companies[0] ?? addCompany('도담페이'),
    jobTitle: '백엔드 개발자',
    jobDescription: null,
    jobUrl: null,
    appliedStatus: 'SAVED',
    appliedDate: null,
    deadline: null,
    coverLetter: null,
    resumeVersion: null,
    source: null,
    location: null,
    workType: null,
    salaryRange: null,
    expired: false,
    ...values,
  }
  db.jobs.push(job)
  return job
}

export function addInterview(job: Job, date: string, type: string | null = null): Interview {
  const interview = { id: nextId++, jobId: job.id, date, type }
  db.interviews.push(interview)
  return interview
}

export function addNote(job: Job, note: string, createdAt: string): Note {
  const saved = { id: nextId++, jobId: job.id, note, createdAt }
  db.notes.push(saved)
  return saved
}

/** An error in the shape that GlobalExceptionHandler sends. */
export function problem(status: number, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json({ status, detail, errors }, { status })
}

const notFound = () => problem(404, '찾을 수 없습니다.')
const noContent = () => new HttpResponse(null, { status: 204 })

function toSummary(job: Job): JobSummary {
  return { ...job, companyId: job.company.id, companyName: job.company.companyName }
}

function matching(search: string | null): Job[] {
  const text = search?.toLowerCase() ?? ''
  return db.jobs.filter((job) => `${job.jobTitle} ${job.company.companyName}`.toLowerCase().includes(text))
}

function byDeadline(direction: 1 | -1) {
  return (a: Job, b: Job) => {
    if (!a.deadline || !b.deadline) return a.deadline ? -1 : b.deadline ? 1 : 0
    return direction * a.deadline.localeCompare(b.deadline)
  }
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
    const count = (status: string) => db.jobs.filter((job) => job.appliedStatus === status).length
    const upcoming = db.jobs
      .filter(({ appliedStatus, deadline }) => appliedStatus === 'SAVED' && deadline && deadline >= day(0) && deadline <= day(7))
      .sort(byDeadline(1))
    return HttpResponse.json({
      totalJobs: db.jobs.length,
      totalApplied: db.jobs.filter((job) => job.appliedDate).length,
      interviews: count('INTERVIEWING'),
      offers: count('OFFER'),
      rejected: count('REJECTED'),
      deadlinesComingSoon: upcoming.length,
      upcomingDeadlines: upcoming.map(toSummary),
    })
  }),

  http.get('/api/companies', () => HttpResponse.json(db.companies)),
  http.post('/api/companies', async ({ request }) => {
    const { companyName, about } = (await request.json()) as Omit<Company, 'id'>
    return HttpResponse.json(addCompany(companyName.trim(), about), { status: 201 })
  }),

  http.get('/api/jobs/status-counts', ({ request }) => {
    const jobs = matching(new URL(request.url).searchParams.get('search'))
    const counts = APPLICATION_STATUSES.map((status) => [
      status,
      jobs.filter((job) => job.appliedStatus === status).length,
    ])
    return HttpResponse.json({ total: jobs.length, counts: Object.fromEntries(counts) })
  }),
  http.get('/api/jobs/duplicates', ({ request }) => {
    const url = new URL(request.url).searchParams.get('url')
    return HttpResponse.json(db.jobs.filter((job) => job.jobUrl === url).map(toSummary))
  }),
  http.get('/api/jobs', ({ request }) => {
    const query = new URL(request.url).searchParams
    const page = Number(query.get('page'))
    const size = Number(query.get('size'))
    const status = query.get('status')
    const jobs = matching(query.get('search'))
      .filter((job) => !status || job.appliedStatus === status)
      .sort(byDeadline(query.get('sort') === 'deadline,desc' ? -1 : 1))
    return HttpResponse.json({
      content: jobs.slice(page * size, (page + 1) * size).map(toSummary),
      page,
      size,
      totalElements: jobs.length,
      totalPages: Math.ceil(jobs.length / size),
    })
  }),
  http.post('/api/jobs', async ({ request }) =>
    HttpResponse.json(addJob(fromRequest((await request.json()) as JobRequest)), { status: 201 }),
  ),
  http.get('/api/jobs/:id', ({ params }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    return job ? HttpResponse.json(job) : problem(404, `공고(id: ${params.id})를 찾을 수 없습니다.`)
  }),
  http.put('/api/jobs/:id', async ({ params, request }) => {
    const job = db.jobs.find(({ id }) => id === Number(params.id))
    if (!job) return notFound()
    return HttpResponse.json(Object.assign(job, fromRequest((await request.json()) as JobRequest)))
  }),
  http.delete('/api/jobs/:id', ({ params }) => {
    db.jobs = db.jobs.filter(({ id }) => id !== Number(params.id))
    return noContent()
  }),

  http.get('/api/interviews', ({ request }) => {
    const jobId = Number(new URL(request.url).searchParams.get('jobId'))
    const interviews = db.interviews.filter((interview) => interview.jobId === jobId)
    return HttpResponse.json(interviews.sort((a, b) => a.date.localeCompare(b.date)))
  }),
  http.post('/api/interviews', async ({ request }) => {
    const interview = { id: nextId++, ...((await request.json()) as Omit<Interview, 'id'>) }
    db.interviews.push(interview)
    return HttpResponse.json(interview, { status: 201 })
  }),
  http.put('/api/interviews/:id', async ({ params, request }) => {
    const interview = db.interviews.find(({ id }) => id === Number(params.id))
    return interview ? HttpResponse.json(Object.assign(interview, await request.json())) : notFound()
  }),
  http.delete('/api/interviews/:id', ({ params }) => {
    db.interviews = db.interviews.filter(({ id }) => id !== Number(params.id))
    return noContent()
  }),

  http.get('/api/notes', ({ request }) => {
    const jobId = Number(new URL(request.url).searchParams.get('jobId'))
    const notes = db.notes.filter((note) => note.jobId === jobId)
    return HttpResponse.json(notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }),
  http.post('/api/notes', async ({ request }) => {
    const { jobId, note } = (await request.json()) as { jobId: number; note: string }
    const saved = { id: nextId++, jobId, note, createdAt: new Date().toISOString() }
    db.notes.push(saved)
    return HttpResponse.json(saved, { status: 201 })
  }),
  http.put('/api/notes/:id', async ({ params, request }) => {
    const note = db.notes.find(({ id }) => id === Number(params.id))
    return note ? HttpResponse.json(Object.assign(note, await request.json())) : notFound()
  }),
  http.delete('/api/notes/:id', ({ params }) => {
    const note = db.notes.find(({ id }) => id === Number(params.id))
    if (!note) return notFound()
    db.notes = db.notes.filter((other) => other !== note)
    return noContent()
  }),
)
