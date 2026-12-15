import {
  ShieldAlert,
  X,
  Activity,
  Gauge,
  Clock,
  Layers,
  AlertTriangle,
  Fingerprint,
  Server,
} from 'lucide-react'

import SeverityBadge from './SeverityBadge'
import StatusBadge from './StatusBadge'

function formatDate(timestamp) {
  if (!timestamp) return '--'

  const date = new Date(timestamp)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleString()
}

function DetailCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Icon size={17} className={color} />
        {title}
      </div>

      <p className="mt-3 break-words text-lg font-semibold text-white">
        {value ?? '--'}
      </p>

    </div>
  )
}

function IncidentDetails({ incident, onClose }) {
  if (!incident) return null

  const isUtilization =
    ['cpu', 'memory', 'disk'].includes(incident.incident_key)

  const isLatency = incident.incident_key === 'application_latency'

  const unit = isUtilization ? '%' : isLatency ? ' ms' : ''

  const currentValue = Number.isFinite(incident.current_value)
    ? `${incident.current_value.toFixed(1)}${unit}`
    : '--'

  const threshold = Number.isFinite(incident.threshold)
    ? `${incident.threshold.toFixed(1)}${unit}`
    : '--'

  const difference =
    Number.isFinite(incident.current_value) &&
    Number.isFinite(incident.threshold)
      ? incident.current_value - incident.threshold
      : null

  const thresholdExceeded =
    difference !== null && difference >= 0

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

      {/* Panel heading */}

      <div className="flex items-start justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3">
            <ShieldAlert size={24} className="text-blue-400" />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">
              Incident Investigation
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Detailed infrastructure incident information
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close incident details"
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X size={21} />
        </button>

      </div>

      {/* Incident identity */}

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/50 p-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h3 className="text-lg font-semibold text-white">
            {incident.title}
          </h3>

          <div className="flex flex-wrap gap-2">

            <SeverityBadge severity={incident.severity} />

            <StatusBadge status={incident.status} />

          </div>

        </div>

        <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">

          <Fingerprint size={16} className="shrink-0" />

          <span className="break-all font-mono">
            {incident.incident_id}
          </span>

        </div>

      </div>

      {/* Incident metrics */}

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <DetailCard
          title="Affected Resource"
          value={incident.affected_resource}
          icon={Server}
          color="text-blue-400"
        />

        <DetailCard
          title="Recorded Value"
          value={currentValue}
          icon={Activity}
          color="text-purple-400"
        />

        <DetailCard
          title="Configured Threshold"
          value={threshold}
          icon={Gauge}
          color="text-amber-400"
        />

        <DetailCard
          title="Occurrences"
          value={incident.occurrences}
          icon={Layers}
          color="text-orange-400"
        />

      </div>

      {/* Utilization visualization */}

      {isUtilization && Number.isFinite(incident.current_value) && (

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/50 p-5">

          <div className="flex items-center justify-between gap-3">

            <h3 className="font-medium text-white">
              Resource Utilization at Last Detection
            </h3>

            <span className="font-semibold text-amber-400">
              {currentValue}
            </span>

          </div>

          <div className="relative mt-5 h-3 rounded-full bg-slate-800">

            <div
              className={`h-full rounded-full ${
                incident.severity === 'CRITICAL'
                  ? 'bg-red-500'
                  : 'bg-amber-500'
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, incident.current_value))}%`,
              }}
            />

            {Number.isFinite(incident.threshold) && (

              <div
                className="absolute -top-1 h-5 w-0.5 bg-white"
                style={{
                  left: `${Math.min(100, Math.max(0, incident.threshold))}%`,
                }}
                title={`Threshold: ${threshold}`}
              />

            )}

          </div>

          <div className="mt-3 flex justify-between text-xs text-slate-500">
            <span>0%</span>
            <span>Threshold: {threshold}</span>
            <span>100%</span>
          </div>

          {thresholdExceeded && (

            <p className="mt-4 text-sm text-amber-400">

              Recorded utilization was {difference.toFixed(1)}
              {' '}percentage points at or above the threshold.

            </p>

          )}

        </div>

      )}

      {/* Incident description */}

      <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

        <div className="flex items-center gap-2 text-amber-400">

          <AlertTriangle size={19} />

          <h3 className="font-semibold">
            Incident Description
          </h3>

        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {incident.message || 'No description available.'}
        </p>

      </div>

      {/* Incident timeline */}

      <div className="mt-6">

        <div className="mb-4 flex items-center gap-2">

          <Clock size={19} className="text-blue-400" />

          <h3 className="font-semibold text-white">
            Incident Timeline
          </h3>

        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <DetailCard
            title="First Detected"
            value={formatDate(incident.created_at)}
            icon={Clock}
            color="text-blue-400"
          />

          <DetailCard
            title="Last Updated"
            value={formatDate(incident.updated_at)}
            icon={Clock}
            color="text-purple-400"
          />

          <DetailCard
            title="Resolved At"
            value={
              incident.resolved_at
                ? formatDate(incident.resolved_at)
                : 'Not resolved'
            }
            icon={Clock}
            color="text-emerald-400"
          />

        </div>

      </div>

    </section>
  )
}

export default IncidentDetails