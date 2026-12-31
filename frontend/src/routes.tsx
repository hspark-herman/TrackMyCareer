import { createRoutesFromElements, Route } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { CompaniesPage } from '@/features/companies/CompaniesPage'
import { CompanyDetailPage } from '@/features/companies/CompanyDetailPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AddInterviewPage } from '@/features/interviews/AddInterviewPage'
import { EditInterviewPage } from '@/features/interviews/EditInterviewPage'
import { InterviewsPage } from '@/features/interviews/InterviewsPage'
import { AddJobPage } from '@/features/jobs/AddJobPage'
import { AllJobsPage } from '@/features/jobs/AllJobsPage'
import { EditJobPage } from '@/features/jobs/EditJobPage'
import { JobDetailPage } from '@/features/jobs/JobDetailPage'
import { NotesPage } from '@/features/notes/NotesPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

export const routes = createRoutesFromElements(
  <Route element={<AppLayout />}>
    <Route index element={<DashboardPage />} />
    <Route path="jobs" element={<AllJobsPage />} />
    <Route path="jobs/new" element={<AddJobPage />} />
    <Route path="jobs/:id" element={<JobDetailPage />} />
    <Route path="jobs/:id/edit" element={<EditJobPage />} />
    <Route path="companies" element={<CompaniesPage />} />
    <Route path="companies/:id" element={<CompanyDetailPage />} />
    <Route path="interviews" element={<InterviewsPage />} />
    <Route path="interviews/new" element={<AddInterviewPage />} />
    <Route path="interviews/:id/edit" element={<EditInterviewPage />} />
    <Route path="notes" element={<NotesPage />} />
    <Route path="settings" element={<SettingsPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Route>,
)
