import {
  AlertTriangle,
  Eye,
  Inbox,
  RefreshCw,
} from 'lucide-react'

import SeverityBadge from './SeverityBadge'
import StatusBadge from './StatusBadge'

function formatDate(timestamp) {
  if (!timestamp) {
    return '--'
  }

  const date = new Date(timestamp)

  if (Number.isNaN(date.getTime())) {
    return '--'
  }

  return date.toLocaleString()
}

function IncidentTable({
  incidents = [],
  loading = false,
  onViewIncident,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

      {/* Table heading */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">

        <div>
          <h2 className="text-lg font-semibold text-white">
            Incident Records
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Monitor and investigate detected infrastructure incidents.
          </p>
        </div>

        <span className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-400">
          {incidents.length} incidents
        </span>

      </div>

      {/* Loading state */}

      {loading ? (

        <div className="flex min-h-64 flex-col items-center justify-center p-8">

          <RefreshCw className="mb-4 h-8 w-8 animate-spin text-blue-400" />

          <p className="text-sm text-slate-400">
            Loading incident records...
          </p>

        </div>

      ) : incidents.length === 0 ? (

        /* Empty state */

        <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">

          <Inbox className="mb-4 h-12 w-12 text-slate-600" />

          <h3 className="font-semibold text-white">
            No incidents found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            No incident records match the current selection.
          </p>

        </div>

      ) : (

        /* Incident records table */

        <div className="overflow-x-auto">

          <table className="w-full min-w-[1100px] text-left text-sm">

            <thead className="border-b border-slate-800 bg-slate-950/50 text-xs uppercase tracking-wide text-slate-400">

              <tr>
                <th scope="col" className="px-5 py-4">
                  Incident
                </th>

                <th scope="col" className="px-5 py-4">
                  Resource
                </th>

                <th scope="col" className="px-5 py-4">
                  Severity
                </th>

                <th scope="col" className="px-5 py-4">
                  Status
                </th>

                <th scope="col" className="px-5 py-4">
                  Occurrences
                </th>

                <th scope="col" className="px-5 py-4">
                  Last Updated
                </th>

                <th scope="col" className="px-5 py-4">
                  Actions
                </th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-800">

              {incidents.map((incident) => (

                <tr
                  key={incident.incident_id}
                  className="transition-colors hover:bg-slate-800/40"
                >

                  {/* Incident title and ID */}

                  <td className="px-5 py-5">

                    <div className="flex items-center gap-3">

                      <div className="shrink-0 rounded-lg bg-amber-500/10 p-2.5">

                        <AlertTriangle
                          size={18}
                          className="text-amber-400"
                        />

                      </div>

                      <div>

                        <p className="font-medium text-white">
                          {incident.title}
                        </p>

                        <p
                          className="mt-1 font-mono text-xs text-slate-500"
                          title={incident.incident_id}
                        >
                          {incident.incident_id?.slice(0, 16)}...
                        </p>

                      </div>

                    </div>

                  </td>

                  {/* Affected resource */}

                  <td className="px-5 py-5">

                    <p className="font-medium text-slate-300">
                      {incident.affected_resource || '--'}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {incident.category || '--'}
                    </p>

                  </td>

                  {/* Severity */}

                  <td className="px-5 py-5">

                    <SeverityBadge
                      severity={incident.severity}
                    />

                  </td>

                  {/* Status */}

                  <td className="px-5 py-5">

                    <StatusBadge
                      status={incident.status}
                    />

                  </td>

                  {/* Occurrence count */}

                  <td className="px-5 py-5">

                    <span className="rounded-lg bg-slate-800 px-3 py-1.5 font-medium text-slate-300">
                      {incident.occurrences ?? 0}
                    </span>

                  </td>

                  {/* Last updated timestamp */}

                  <td className="whitespace-nowrap px-5 py-5 text-xs text-slate-400">

                    {formatDate(incident.updated_at)}

                  </td>

                  {/* View details button */}

                  <td className="px-5 py-5">

                    <button
                      type="button"
                      onClick={() =>
                        onViewIncident?.(incident)
                      }
                      disabled={!onViewIncident}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition-colors hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      <Eye size={15} />

                      View Details

                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

      {/* Table footer */}

      <div className="border-t border-slate-800 px-5 py-4 text-xs text-slate-500">

        Showing {incidents.length} incident records

      </div>

    </section>
  )
}

export default IncidentTable