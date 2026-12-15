import {
  BrowserRouter,
  Routes,
  Route
} from 'react-router-dom'

import { Construction } from 'lucide-react'

import DashboardLayout from './layouts/DashboardLayout'

import Dashboard from './pages/Dashboard'

import Monitoring from './pages/Monitoring'


function PlaceholderPage({ title }) {

  return (

    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">

      <Construction className="mb-6 h-14 w-14 text-blue-400" />

      <h1 className="text-3xl font-bold text-white">

        {title}

      </h1>

      <p className="mt-4 text-slate-400">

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

          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="monitoring"
            element={<Monitoring />}
          />

          <Route
            path="incidents"
            element={
              <PlaceholderPage title="Incident Management" />
            }
          />

          <Route
            path="ai-analysis"
            element={
              <PlaceholderPage title="AI Incident Analysis" />
            }
          />

          <Route
            path="applications"
            element={
              <PlaceholderPage title="Application Health" />
            }
          />

          <Route
            path="logs"
            element={
              <PlaceholderPage title="System Logs" />
            }
          />

          <Route
            path="settings"
            element={
              <PlaceholderPage title="Settings" />
            }
          />

          <Route
            path="*"
            element={
              <PlaceholderPage title="Page Not Found" />
            }
          />

        </Route>

      </Routes>

    </BrowserRouter>

  )

}


export default App