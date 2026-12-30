import { BrowserRouter, Route, Routes } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { ComingSoonPage } from '@/components/layout/ComingSoonPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AddJobPage } from '@/features/jobs/AddJobPage'
import { AllJobsPage } from '@/features/jobs/AllJobsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="jobs" element={<AllJobsPage />} />
          <Route path="jobs/new" element={<AddJobPage />} />
          <Route path="*" element={<ComingSoonPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
