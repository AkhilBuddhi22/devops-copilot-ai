const statusStyles = {
  NORMAL: {
    text: 'text-emerald-400',
    background: 'bg-emerald-500/10',
    progress: 'bg-emerald-500',
    label: 'Normal',
  },

  WARNING: {
    text: 'text-amber-400',
    background: 'bg-amber-500/10',
    progress: 'bg-amber-500',
    label: 'Warning',
  },

  CRITICAL: {
    text: 'text-red-400',
    background: 'bg-red-500/10',
    progress: 'bg-red-500',
    label: 'Critical',
  },

  UNKNOWN: {
    text: 'text-slate-400',
    background: 'bg-slate-500/10',
    progress: 'bg-slate-500',
    label: 'Unavailable',
  },
}

function MetricCard({
  title,
  value,
  status = 'UNKNOWN',
  icon: Icon,
  description,
}) {
  const style = statusStyles[status] || statusStyles.UNKNOWN

  const hasValue = typeof value === 'number'
    && Number.isFinite(value)

  const percentage = hasValue
    ? Math.min(100, Math.max(0, value))
    : 0

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 transition-colors hover:border-slate-700">

      <div className="flex items-center justify-between gap-3">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">

          <Icon className="h-6 w-6 text-blue-400" />

        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${style.background} ${style.text}`}
        >
          {style.label}
        </span>

      </div>

      <h3 className="mt-5 text-sm font-medium text-slate-400">
        {title}
      </h3>

      <div className="mt-2 text-4xl font-bold text-white">

        {hasValue ? `${value.toFixed(1)}%` : '--'}

      </div>

      <div
        className="mt-5 h-2 overflow-hidden rounded-full bg-slate-800"
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasValue ? percentage : undefined}
      >

        <div
          className={`h-full rounded-full transition-all duration-500 ${style.progress}`}
          style={{ width: `${percentage}%` }}
        />

      </div>

      <p className="mt-4 text-xs text-slate-500">
        {description}
      </p>

    </div>
  )
}

export default MetricCard