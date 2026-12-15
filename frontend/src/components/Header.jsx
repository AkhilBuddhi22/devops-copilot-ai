import {
  Menu,
  Bell,
  UserCircle,
} from 'lucide-react'

function Header({
  onMenuClick,
  backendStatus = 'pending',
}) {
  const statusConfig = {
    online: {
      label: 'Backend Online',
      color: 'text-emerald-400',
      dot: 'bg-emerald-400',
    },
    offline: {
      label: 'Backend Offline',
      color: 'text-red-400',
      dot: 'bg-red-400',
    },
    pending: {
      label: 'Backend Not Connected',
      color: 'text-amber-400',
      dot: 'bg-amber-400',
    },
  }

  const status =
    statusConfig[backendStatus] || statusConfig.pending

  return (
    <header className="flex min-h-20 items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-4 sm:px-6">

      <div className="flex items-center gap-4">

        <button
          onClick={onMenuClick}
          className="text-slate-400 hover:text-white lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={24} />
        </button>

        <div>

          <h2 className="text-lg font-semibold text-white">
            Monitoring Console
          </h2>

          <p className="hidden text-xs text-slate-500 sm:block">
            Infrastructure observability and incident intelligence
          </p>

        </div>

      </div>

      <div className="flex items-center gap-4">

        <div
          className={`
            flex items-center gap-2 rounded-full
            border border-slate-700 px-3 py-2
            text-xs ${status.color}
          `}
        >

          <span className={`h-2 w-2 rounded-full ${status.dot}`} />

          <span>{status.label}</span>

        </div>

        <Bell
          className="hidden h-5 w-5 text-slate-500 sm:block"
          aria-hidden="true"
        />

        <UserCircle
          className="hidden h-8 w-8 text-slate-400 sm:block"
          aria-hidden="true"
        />

      </div>

    </header>
  )
}

export default Header