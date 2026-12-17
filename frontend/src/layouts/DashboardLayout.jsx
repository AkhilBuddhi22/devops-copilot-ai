import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'

import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import PublicDemoBanner from '../components/PublicDemoBanner'

import { getHealth } from '../services/api'

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [backendStatus, setBackendStatus] =
    useState('pending')

  useEffect(() => {
    let active = true
    let timer

    async function checkBackendHealth() {
      try {
        const response = await getHealth()

        if (active) {
          setBackendStatus(
            response.status === 'ok'
              ? 'online'
              : 'offline'
          )
        }
      } catch {
        if (active) {
          setBackendStatus('offline')
        }
      } finally {
        if (active) {
          timer = setTimeout(checkBackendHealth, 10000)
        }
      }
    }

    checkBackendHealth()

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [])

  return (
    <div className="flex min-h-screen bg-slate-950">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">

        <Header
          onMenuClick={() => setSidebarOpen(true)}
          backendStatus={backendStatus}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">

          <PublicDemoBanner />

          <Outlet />

        </main>

        <footer className="border-t border-slate-800 px-6 py-4 text-center text-xs text-slate-500">

          DevOps Copilot AI — Infrastructure Monitoring
          & Incident Intelligence

        </footer>

      </div>

    </div>
  )
}

export default DashboardLayout