import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Construction } from 'lucide-react'

import DashboardLayout from './layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Monitoring from './pages/Monitoring'
import Incidents from './pages/Incidents'

function PlaceholderPage({ title }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center">

      <Construction
        size={48}
        className="mx-auto mb-4 text-blue-400"
      />

      <h1 className="text-2xl font-bold text-white">
        {title}
      </h1>

      <p className="mt-3 text-slate-400">
        This module is currently under development.
      </p>

    </div>
  )
}

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<DashboardLayout />}>

          <Route index element={<Dashboard />} />

          <Route
            path="monitoring"
            element={<Monitoring />}
          />

          <Route
            path="incidents"
            element={<Incidents />}
          />

          <Route
            path="ai-analysis"
            element={<PlaceholderPage title="AI Analysis" />}
          />

          <Route
            path="applications"
            element={<PlaceholderPage title="Applications" />}
          />

          <Route
            path="logs"
            element={<PlaceholderPage title="System Logs" />}
          />

          <Route
            path="settings"
            element={<PlaceholderPage title="Settings" />}
          />

          <Route
            path="*"
            element={<PlaceholderPage title="Page Not Found" />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  )
}

export default App