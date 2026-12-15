import { useMemo, useState } from 'react'

import {
  ShieldAlert,
  RefreshCw,
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react'

import useIncidents from '../hooks/useIncidents'
import IncidentSummary from '../components/IncidentSummary'
import IncidentFilters from '../components/IncidentFilters'
import IncidentTable from '../components/IncidentTable'
import IncidentDetails from '../components/IncidentDetails'
import AIInvestigationPanel from '../components/AIInvestigationPanel'

function Incidents() {
  const {
    incidents,
    summary,
    loading,
    detecting,
    error,
    detectionError,
    successMessage,
    lastUpdated,
    fetchIncidents,
    runDetection,
    clearMessages,
  } = useIncidents()

  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [resource, setResource] = useState('ALL')
  const [selectedIncidentId, setSelectedIncidentId] = useState(null)

  // Generate resource filter options

  const resources = useMemo(() => {
    return [
      ...new Set(
        incidents
          .map((incident) => incident.affected_resource)
          .filter(Boolean)
      ),
    ].sort()
  }, [incidents])

  // Apply search and filters

  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase()

    return incidents.filter((incident) => {
      const searchableText = [
        incident.incident_id,
        incident.title,
        incident.affected_resource,
        incident.category,
        incident.message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const matchesSearch =
        !query || searchableText.includes(query)

      const matchesSeverity =
        severity === 'ALL' ||
        incident.severity === severity

      const matchesStatus =
        status === 'ALL' ||
        incident.status === status

      const matchesResource =
        resource === 'ALL' ||
        incident.affected_resource === resource

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus &&
        matchesResource
      )
    })
  }, [incidents, search, severity, status, resource])

  const selectedIncident = incidents.find(
    (incident) =>
      incident.incident_id === selectedIncidentId
  )

  function resetFilters() {
    setSearch('')
    setSeverity('ALL')
    setStatus('ALL')
    setResource('ALL')
  }

  return (
    <div className="space-y-6">

      {/* Page header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-blue-400">

            <ShieldAlert size={17} />

            Infrastructure Reliability

          </div>

          <h1 className="text-3xl font-bold text-white">
            Incident Management
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Detect, monitor and investigate infrastructure incidents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            onClick={fetchIncidents}
            disabled={loading || detecting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300 transition-colors hover:bg-slate-800 disabled:opacity-50"
          >

            <RefreshCw size={16} />

            Refresh

          </button>

          <button
            type="button"
            onClick={runDetection}
            disabled={detecting || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {detecting ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <ScanLine size={17} />
            )}

            {detecting
              ? 'Detecting Incidents...'
              : 'Run Incident Detection'}

          </button>

        </div>

      </div>

      {/* API refresh information */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">

        <div className="flex items-center gap-2 text-sm">

          <span
            className={`h-2.5 w-2.5 rounded-full ${
              error
                ? 'bg-red-400'
                : loading
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />

          <span className="text-slate-300">

            {error
              ? 'Incident data unavailable'
              : loading
                ? 'Connecting to incident service...'
                : 'Incident monitoring active'}

          </span>

        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">

          <Clock size={14} />

          {lastUpdated
            ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
            : 'Waiting for incident data'}

          {' | Auto-refresh: 10s'}

        </div>

      </div>

      {/* Data retrieval error */}

      {error && (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >

          <AlertTriangle size={19} className="shrink-0" />

          <div>
            <p className="font-semibold">
              Unable to refresh incidents
            </p>

            <p className="mt-1">{error}</p>

            <p className="mt-1">
              Previously loaded records may be outdated.
            </p>
          </div>

        </div>

      )}

      {/* Detection error */}

      {detectionError && (

        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >

          <div className="flex items-center gap-3">

            <AlertTriangle size={19} />

            {detectionError}

          </div>

          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss error"
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* Detection success */}

      {successMessage && (

        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400"
        >

          <div className="flex items-center gap-3">

            <CheckCircle2 size={19} />

            {successMessage}

          </div>

          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss message"
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* Incident summary */}

      <IncidentSummary
        summary={summary}
        loading={loading}
      />

      {/* Search and filtering */}

      <IncidentFilters
        search={search}
        severity={severity}
        status={status}
        resource={resource}
        resources={resources}
        totalCount={incidents.length}
        filteredCount={filteredIncidents.length}
        onSearchChange={setSearch}
        onSeverityChange={setSeverity}
        onStatusChange={setStatus}
        onResourceChange={setResource}
        onReset={resetFilters}
      />

      {/* Incident records */}

      <IncidentTable
        incidents={filteredIncidents}
        loading={loading}
        onViewIncident={(incident) =>
          setSelectedIncidentId(incident.incident_id)
        }
      />

      {/* Detailed incident investigation */}

{selectedIncident && (
  <div className="space-y-6">

    <IncidentDetails
      incident={selectedIncident}
      onClose={() => setSelectedIncidentId(null)}
    />

    <AIInvestigationPanel
      key={selectedIncident.incident_id}
      incidentId={selectedIncident.incident_id}
    />

  </div>
)}

      {selectedIncident && (

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <div className="flex items-center justify-between gap-3">

            <h2 className="text-lg font-semibold text-white">
              Selected Incident
            </h2>

            <button
              type="button"
              onClick={() => setSelectedIncidentId(null)}
              aria-label="Close incident details"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
            >
              <X size={20} />
            </button>

          </div>

          <h3 className="mt-4 font-medium text-white">
            {selectedIncident.title}
          </h3>

          <p className="mt-2 break-all font-mono text-xs text-slate-500">
            {selectedIncident.incident_id}
          </p>

          <p className="mt-3 text-sm text-slate-400">
            {selectedIncident.message}
          </p>

          <p className="mt-4 text-xs text-blue-400">
            Detailed investigation and AI analysis will be added next.
          </p>

        </section>

      )}

    </div>
  )
}

export default Incidents