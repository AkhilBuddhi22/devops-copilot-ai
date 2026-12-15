import { AlertTriangle, AlertOctagon, Info } from 'lucide-react'

const severityStyles = {
  CRITICAL: {
    style: 'border-red-500/30 bg-red-500/10 text-red-400',
    icon: AlertOctagon,
    label: 'Critical',
  },
  WARNING: {
    style: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    icon: AlertTriangle,
    label: 'Warning',
  },
  INFO: {
    style: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
    icon: Info,
    label: 'Info',
  },
}

function SeverityBadge({ severity }) {
  const config = severityStyles[severity?.toUpperCase()] || {
    style: 'border-slate-700 bg-slate-800 text-slate-400',
    icon: Info,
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

export default SeverityBadge