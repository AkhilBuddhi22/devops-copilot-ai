import {
  Search,
  Filter,
  RotateCcw,
} from 'lucide-react'

function IncidentFilters({
  search = '',
  severity = 'ALL',
  status = 'ALL',
  resource = 'ALL',
  resources = [],
  totalCount = 0,
  filteredCount = 0,
  onSearchChange,
  onSeverityChange,
  onStatusChange,
  onResourceChange,
  onReset,
}) {
  const hasActiveFilters =
    search.trim() !== '' ||
    severity !== 'ALL' ||
    status !== 'ALL' ||
    resource !== 'ALL'

  const selectClassName =
    'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-300 outline-none transition-colors focus:border-blue-500'

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      {/* Filter heading */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="rounded-lg bg-blue-500/10 p-2.5">

            <Filter size={20} className="text-blue-400" />

          </div>

          <div>

            <h2 className="font-semibold text-white">
              Search and Filters
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Find and investigate specific incidents.
            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilters}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >

          <RotateCcw size={14} />

          Reset Filters

        </button>

      </div>

      {/* Filter controls */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

        {/* Search input */}

        <div>

          <label
            htmlFor="incident-search"
            className="mb-2 block text-xs font-medium text-slate-400"
          >
            Search Incidents
          </label>

          <div className="relative">

            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              id="incident-search"
              type="search"
              value={search}
              onChange={(event) =>
                onSearchChange?.(event.target.value)
              }
              placeholder="Search incidents..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
            />

          </div>

        </div>

        {/* Severity filter */}

        <div>

          <label
            htmlFor="incident-severity"
            className="mb-2 block text-xs font-medium text-slate-400"
          >
            Severity
          </label>

          <select
            id="incident-severity"
            value={severity}
            onChange={(event) =>
              onSeverityChange?.(event.target.value)
            }
            className={selectClassName}
          >

            <option value="ALL">All Severities</option>

            <option value="CRITICAL">Critical</option>

            <option value="WARNING">Warning</option>

          </select>

        </div>

        {/* Status filter */}

        <div>

          <label
            htmlFor="incident-status"
            className="mb-2 block text-xs font-medium text-slate-400"
          >
            Status
          </label>

          <select
            id="incident-status"
            value={status}
            onChange={(event) =>
              onStatusChange?.(event.target.value)
            }
            className={selectClassName}
          >

            <option value="ALL">All Statuses</option>

            <option value="OPEN">Open</option>

            <option value="RESOLVED">Resolved</option>

          </select>

        </div>

        {/* Resource filter */}

        <div>

          <label
            htmlFor="incident-resource"
            className="mb-2 block text-xs font-medium text-slate-400"
          >
            Affected Resource
          </label>

          <select
            id="incident-resource"
            value={resource}
            onChange={(event) =>
              onResourceChange?.(event.target.value)
            }
            className={selectClassName}
          >

            <option value="ALL">All Resources</option>

            {resources.map((item) => (

              <option key={item} value={item}>
                {item}
              </option>

            ))}

          </select>

        </div>

      </div>

      {/* Filter results */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">

        <p className="text-xs text-slate-400">

          Showing{' '}

          <span className="font-semibold text-blue-400">
            {filteredCount}
          </span>

          {' '}of{' '}

          <span className="font-semibold text-white">
            {totalCount}
          </span>

          {' '}incidents

        </p>

        {hasActiveFilters && (

          <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs text-blue-400">

            Filters Active

          </span>

        )}

      </div>

    </section>
  )
}

export default IncidentFilters