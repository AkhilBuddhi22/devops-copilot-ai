import { CircleAlert, CheckCircle2, CircleHelp } from 'lucide-react'

const statusStyles = {
  OPEN: {
    style: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    icon: CircleAlert,
    label: 'Open',
  },
  RESOLVED: {
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    icon: CheckCircle2,
    label: 'Resolved',
  },
}

function StatusBadge({ status }) {
  const config = statusStyles[status?.toUpperCase()] || {
    style: 'border-slate-700 bg-slate-800 text-slate-400',
    icon: CircleHelp,
    label: 'Unknown',
  }

  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${config.style}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  )
}

export default StatusBadge