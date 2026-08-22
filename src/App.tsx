import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import JobConfigPage from './pages/JobConfigPage'
import ImportPage from './pages/ImportPage'
import ResultsPage from './pages/ResultsPage'
import ResumeDetailPage from './pages/ResumeDetailPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/results" replace />} />
        <Route path="/config" element={<JobConfigPage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/results/:id" element={<ResumeDetailPage />} />
        <Route path="*" element={<Navigate to="/results" replace />} />
      </Route>
    </Routes>
  )
}
