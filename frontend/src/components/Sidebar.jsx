import {
  Activity,
  LayoutDashboard,
  Monitor,
  AlertTriangle,
  BrainCircuit,
  HeartPulse,
  FileText,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'

const navigationItems = [
  {
    name: 'Overview',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    name: 'Monitoring',
    path: '/monitoring',
    icon: Monitor,
  },
  {
    name: 'Incidents',
    path: '/incidents',
    icon: AlertTriangle,
  },
  {
    name: 'AI Analysis',
    path: '/ai-analysis',
    icon: BrainCircuit,
  },
  {
    name: 'Application Health',
    path: '/applications',
    icon: HeartPulse,
  },
  {
    name: 'System Logs',
    path: '/logs',
    icon: FileText,
  },
  {
    name: 'Settings',
    path: '/settings',
    icon: Settings,
  },
]

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile overlay */}

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 flex-col
          border-r border-slate-800
          bg-slate-900
          transition-transform duration-300
          lg:static lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >

        {/* Brand */}

        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-5">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">

            <Activity className="h-6 w-6 text-blue-400" />

          </div>

          <div className="flex-1">

            <h1 className="text-sm font-bold text-white">
              DevOps Copilot AI
            </h1>

            <p className="mt-1 text-xs text-slate-500">
              Intelligent Monitoring
            </p>

          </div>

          <button
            onClick={onClose}
            className="text-slate-400 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navigation */}

        <nav className="flex-1 overflow-y-auto px-3 py-6">

          <p className="mb-4 px-3 text-xs font-semibold tracking-wider text-slate-500">
            WORKSPACE
          </p>

          <div className="space-y-2">

            {navigationItems.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onClose}
                  className={({ isActive }) => `
                    flex items-center gap-3
                    rounded-lg px-3 py-3
                    text-sm font-medium
                    transition-colors duration-200
                    ${
                      isActive
                        ? 'bg-blue-500/10 text-blue-400'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }
                  `}
                >

                  <Icon className="h-5 w-5 shrink-0" />

                  <span>{item.name}</span>

                </NavLink>
              )
            })}

          </div>

        </nav>

        {/* Footer */}

        <div className="border-t border-slate-800 p-4">

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <div className="flex items-center gap-2">

              <ShieldCheck className="h-5 w-5 text-blue-400" />

              <span className="text-sm font-medium text-slate-200">
                Monitoring Workspace
              </span>

            </div>

            <p className="mt-2 text-xs text-slate-500">
              Local development environment
            </p>

          </div>

          <p className="mt-4 text-center text-xs text-slate-600">
            DevOps Copilot AI v1.0.0
          </p>

        </div>

      </aside>
    </>
  )
}

export default Sidebar