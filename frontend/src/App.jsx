import { lazy, Suspense } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import {
  Construction,
  LoaderCircle,
} from 'lucide-react'

import DashboardLayout from './layouts/DashboardLayout'

// ==========================================
// LAZY-LOADED APPLICATION PAGES
// ==========================================

const Dashboard = lazy(
  () => import('./pages/Dashboard')
)

const Monitoring = lazy(
  () => import('./pages/Monitoring')
)

const Incidents = lazy(
  () => import('./pages/Incidents')
)

const AIAnalysis = lazy(
  () => import('./pages/AIAnalysis')
)

const ApplicationHealth = lazy(
  () => import('./pages/ApplicationHealth')
)
const SystemLogs = lazy(() => import('./pages/SystemLogs'))

const Settings = lazy(() => import('./pages/Settings'))

// ==========================================
// PAGE LOADING INDICATOR
// ==========================================

function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-12"
    >

      <LoaderCircle
        size={36}
        className="animate-spin text-blue-400"
        aria-hidden="true"
      />

      <p className="text-sm font-medium text-slate-300">
        Loading workspace...
      </p>

      <p className="text-xs text-slate-500">
        Preparing the requested monitoring module.
      </p>

    </div>
  )
}

// ==========================================
// PLACEHOLDER PAGE
// ==========================================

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

// ==========================================
// APPLICATION ROUTING
// ==========================================

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<DashboardLayout />}>

          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <Dashboard />
              </Suspense>
            }
          />

          <Route
            path="monitoring"
            element={
              <Suspense fallback={<PageLoader />}>
                <Monitoring />
              </Suspense>
            }
          />

          <Route
            path="incidents"
            element={
              <Suspense fallback={<PageLoader />}>
                <Incidents />
              </Suspense>
            }
          />

          <Route
            path="ai-analysis"
            element={
              <Suspense fallback={<PageLoader />}>
                <AIAnalysis />
              </Suspense>
            }
          />

          <Route
            path="applications"
            element={
              <Suspense fallback={<PageLoader />}>
                <ApplicationHealth />
              </Suspense>
            }
          />

          <Route
  path="/logs"
  element={
    <Suspense fallback={<PageLoader />}>
      <SystemLogs />
    </Suspense>
  }
/>

          <Route
            path="settings"
            element={
              <Suspense fallback={<PageLoader />}>
                <Settings />
              </Suspense>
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