import { BrowserRouter, Route, Routes } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AddJobPage } from '@/features/jobs/AddJobPage'
import { AllJobsPage } from '@/features/jobs/AllJobsPage'
import { EditJobPage } from '@/features/jobs/EditJobPage'
import { JobDetailPage } from '@/features/jobs/JobDetailPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="jobs" element={<AllJobsPage />} />
          <Route path="jobs/new" element={<AddJobPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="jobs/:id/edit" element={<EditJobPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
