import { PUBLIC_DEMO_MODE } from '../config/demo'
import { useState } from 'react'

import {
  FileText,
  RefreshCw,
  Search,
  Filter,
  Info,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  Activity,
  Clock,
  Terminal,
  CheckCircle2,
} from 'lucide-react'

import useSystemLogs from '../hooks/useSystemLogs'

// ==========================================
// LOG SEVERITY CONFIGURATION
// ==========================================

const LEVELS = [
  'ALL',
  'DEBUG',
  'INFO',
  'WARNING',
  'ERROR',
  'CRITICAL',
]

const levelStyles = {
  DEBUG: 'border-slate-500/20 bg-slate-500/10 text-slate-400',
  INFO: 'border-blue-500/20 bg-blue-500/10 text-blue-400',
  WARNING: 'border-amber-500/20 bg-amber-500/10 text-amber-400',
  ERROR: 'border-red-500/20 bg-red-500/10 text-red-400',
  CRITICAL: 'border-rose-500/20 bg-rose-500/10 text-rose-400',
}

// ==========================================
// LOG SEVERITY BADGE
// ==========================================

function LogLevelBadge({ level }) {
  return (
    <span
      className={`
        inline-flex rounded-full border
        px-2.5 py-1 text-xs font-semibold
        ${levelStyles[level] || levelStyles.DEBUG}
      `}
    >
      {level}
    </span>
  )
}

// ==========================================
// STATISTICS CARD
// ==========================================

function LogStatisticsCard({
  icon: Icon,
  title,
  value,
  description,
  color,
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-400">
          {title}
        </p>

        <div
          className={`rounded-xl p-2.5 ${color}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">
        {value ?? '--'}
      </p>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>
    </div>
  )
}

// ==========================================
// SYSTEM LOGS PAGE
// ==========================================

export default function SystemLogs() {
  const {
    logs,
    statistics,
    loading,
    refreshing,
    error,
    lastUpdated,
    monitoringStatus,
    refresh,
    refreshInterval,
    logLimit,
  } = useSystemLogs()

  const [search, setSearch] = useState('')

  const [selectedLevel, setSelectedLevel] =
    useState('ALL')

  // ========================================
  // SEARCH AND FILTERING
  // ========================================

  const normalizedSearch =
    search.trim().toLowerCase()

  const filteredLogs = logs.filter((log) => {
    const matchesLevel =
      selectedLevel === 'ALL' ||
      log.level === selectedLevel

    const searchableText = [
      log.timestamp,
      log.level,
      log.message,
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      searchableText.includes(normalizedSearch)

    return matchesLevel && matchesSearch
  })

  const hasActiveFilters =
    normalizedSearch.length > 0 ||
    selectedLevel !== 'ALL'

  const hasLoadedData = lastUpdated !== null

  function resetFilters() {
    setSearch('')
    setSelectedLevel('ALL')
  }

  const severityDistribution = [
    {
      level: 'DEBUG',
      count: statistics.debugLogs,
      color: 'bg-slate-500',
    },
    {
      level: 'INFO',
      count: statistics.infoLogs,
      color: 'bg-blue-500',
    },
    {
      level: 'WARNING',
      count: statistics.warningLogs,
      color: 'bg-amber-500',
    },
    {
      level: 'ERROR',
      count: statistics.errorLogs,
      color: 'bg-red-500',
    },
    {
      level: 'CRITICAL',
      count: statistics.criticalLogs,
      color: 'bg-rose-500',
    },
  ]

  return (
    <div className="space-y-8">

      {/* ==================================
          PAGE HEADER
      ================================== */}

      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <p className="text-sm font-medium text-blue-400">
            Application Observability
          </p>

          <h1 className="mt-1 text-3xl font-bold text-white">
            System Logs
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor structured application events,
            warnings and errors.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading || refreshing}
          className="
            inline-flex items-center justify-center
            gap-2 rounded-xl bg-blue-600 px-4 py-3
            text-sm font-medium text-white
            transition hover:bg-blue-500
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <RefreshCw
            className={`h-4 w-4 ${
              refreshing ? 'animate-spin' : ''
            }`}
          />

          Refresh Logs
        </button>

      </section>

      {/* ==================================
          MONITORING INFORMATION
      ================================== */}

      <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">

        <div className="flex items-start gap-3">

          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />

          <div>
            <h2 className="font-semibold text-blue-300">
              {PUBLIC_DEMO_MODE ? 'Synthetic Application Logs' : 'Recent Application Logs'}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {PUBLIC_DEMO_MODE ? (
                `This viewer displays ${logLimit} synthetic log entries generated for demonstration purposes.`
              ) : (
                <>
                  This viewer retrieves the latest {logLimit}{' '}
              log entries from the active application
              log file.
                </>
              )}
            </p>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Logs refresh approximately every{' '}
              {refreshInterval / 1000} seconds after
              each request completes. Statistics and
              filters apply only to the loaded entries.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {PUBLIC_DEMO_MODE
                ? 'No real operational log files are exposed.'
                : 'Rotated log files and complete historical archives are not included.'}
            </p>
          </div>

        </div>

      </section>

      {/* ==================================
          MONITORING STATUS
      ================================== */}

      {loading ? (

        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4"
        >
          <RefreshCw className="h-5 w-5 animate-spin text-blue-400" />

          <p className="text-sm text-blue-300">
            Retrieving system logs...
          </p>
        </div>

      ) : error ? (

        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <div className="flex items-start gap-3">

            <AlertTriangle className="h-5 w-5 shrink-0 text-red-400" />

            <div>
              <p className="font-semibold text-red-400">
                Log monitoring unavailable
              </p>

              <p className="mt-1 break-words text-sm text-slate-400">
                {error}
              </p>

              {hasLoadedData && (
                <p className="mt-2 text-sm text-slate-400">
                  Displaying previously retrieved logs.
                  Current information may be outdated.
                </p>
              )}
            </div>

          </div>
        </div>

      ) : monitoringStatus === 'ACTIVE' ? (

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

          <div className="flex items-center gap-2">

            <CheckCircle2 className="h-5 w-5 text-emerald-400" />

            <p className="text-sm font-medium text-emerald-400">
              {PUBLIC_DEMO_MODE ? 'Synthetic log feed active' : 'Log monitoring active'}
            </p>

          </div>

          {lastUpdated && (
            <div className="flex items-center gap-2 text-xs text-slate-400">

              <Clock className="h-4 w-4" />

              Last updated:{' '}
              {lastUpdated.toLocaleTimeString()}

            </div>
          )}

        </div>

      ) : null}

      {/* ==================================
          LOG STATISTICS
      ================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <LogStatisticsCard
          icon={FileText}
          title="Total Logs"
          value={hasLoadedData ? statistics.totalLogs : null}
          description="Entries in the current snapshot"
          color="bg-blue-500/10 text-blue-400"
        />

        <LogStatisticsCard
          icon={Info}
          title="INFO Logs"
          value={hasLoadedData ? statistics.infoLogs : null}
          description="Normal application events"
          color="bg-blue-500/10 text-blue-400"
        />

        <LogStatisticsCard
          icon={AlertTriangle}
          title="WARNING Logs"
          value={hasLoadedData ? statistics.warningLogs : null}
          description="Potential application issues"
          color="bg-amber-500/10 text-amber-400"
        />

        <LogStatisticsCard
          icon={XCircle}
          title="ERROR Logs"
          value={hasLoadedData ? statistics.errorLogs : null}
          description="Application error events"
          color="bg-red-500/10 text-red-400"
        />

        <LogStatisticsCard
          icon={ShieldAlert}
          title="CRITICAL Logs"
          value={hasLoadedData ? statistics.criticalLogs : null}
          description="Critical application failures"
          color="bg-rose-500/10 text-rose-400"
        />

        <LogStatisticsCard
          icon={Activity}
          title="Issue Logs"
          value={hasLoadedData ? statistics.issueLogs : null}
          description="Warnings, errors and critical events"
          color="bg-purple-500/10 text-purple-400"
        />

      </section>

      {/* ==================================
          SEVERITY DISTRIBUTION
      ================================== */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <h2 className="text-lg font-semibold text-white">
          Log Severity Distribution
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Breakdown of the currently loaded log entries.
        </p>

        <div className="mt-6 space-y-5">

          {severityDistribution.map((item) => {
            const percentage =
              statistics.totalLogs > 0
                ? (item.count / statistics.totalLogs) * 100
                : 0

            return (
              <div key={item.level}>

                <div className="mb-2 flex items-center justify-between gap-3">

                  <LogLevelBadge level={item.level} />

                  <span className="text-sm text-slate-400">
                    {hasLoadedData
                      ? `${item.count} (${percentage.toFixed(1)}%)`
                      : '--'}
                  </span>

                </div>

                <div
                  role="progressbar"
                  aria-label={`${item.level} log distribution`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    hasLoadedData ? percentage : undefined
                  }
                  className="h-2 overflow-hidden rounded-full bg-slate-800"
                >

                  <div
                    className={`h-full rounded-full transition-all ${item.color}`}
                    style={{
                      width: `${percentage}%`,
                    }}
                  />

                </div>

              </div>
            )
          })}

        </div>

      </section>

      {/* ==================================
          SEARCH AND FILTERS
      ================================== */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="flex items-center gap-2">

          <Filter className="h-5 w-5 text-blue-400" />

          <h2 className="text-lg font-semibold text-white">
            Search and Filter Logs
          </h2>

        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">

          <div className="md:col-span-2">

            <label
              htmlFor="log-search"
              className="mb-2 block text-sm text-slate-400"
            >
              Search logs
            </label>

            <div className="relative">

              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-500" />

              <input
                id="log-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search messages, timestamps or severity..."
                className="
                  w-full rounded-xl border
                  border-slate-700 bg-slate-950
                  py-3 pl-10 pr-4 text-sm
                  text-white placeholder:text-slate-500
                  focus:border-blue-500 focus:outline-none
                "
              />

            </div>

          </div>

          <div>

            <label
              htmlFor="log-level"
              className="mb-2 block text-sm text-slate-400"
            >
              Log severity
            </label>

            <select
              id="log-level"
              value={selectedLevel}
              onChange={(event) =>
                setSelectedLevel(event.target.value)
              }
              className="
                w-full rounded-xl border
                border-slate-700 bg-slate-950
                px-4 py-3 text-sm text-white
                focus:border-blue-500 focus:outline-none
              "
            >

              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level === 'ALL'
                    ? 'All Levels'
                    : level}
                </option>
              ))}

            </select>

          </div>

        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

          <p className="text-sm text-slate-400">
            Showing {filteredLogs.length} of{' '}
            {logs.length} loaded logs
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-medium text-blue-400 hover:text-blue-300"
            >
              Reset Filters
            </button>
          )}

        </div>

      </section>

      {/* ==================================
          LOG TABLE
      ================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-6">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-500/10 p-3">

              <Terminal className="h-5 w-5 text-blue-400" />

            </div>

            <div>

              <h2 className="text-lg font-semibold text-white">
                Application Log Stream
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Latest retrieved entries, newest first
              </p>

            </div>

          </div>

          <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-400">
            {filteredLogs.length} entries
          </span>

        </div>

        {loading ? (

          <div className="p-12 text-center text-sm text-slate-400">
            Loading application log entries...
          </div>

        ) : error && !hasLoadedData ? (

          <div className="p-12 text-center">

            <AlertTriangle className="mx-auto h-10 w-10 text-red-400" />

            <h3 className="mt-4 font-semibold text-white">
              Unable to retrieve logs
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Check backend connectivity and try refreshing.
            </p>

          </div>

        ) : filteredLogs.length === 0 ? (

          <div className="p-12 text-center">

            <FileText className="mx-auto h-10 w-10 text-slate-600" />

            <h3 className="mt-4 font-semibold text-white">
              {hasActiveFilters
                ? 'No matching logs'
                : 'No logs available'}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {hasActiveFilters
                ? 'Try changing your search or severity filter.'
                : 'Application events will appear here when available.'}
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                Clear Filters
              </button>
            )}

          </div>

        ) : (

          <div className="max-h-[650px] overflow-auto">

            <table className="w-full min-w-[720px] text-left text-sm">

              <thead className="sticky top-0 z-10 bg-slate-800">

                <tr>

                  <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                    Timestamp
                  </th>

                  <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                    Severity
                  </th>

                  <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                    Message
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-800">

                {filteredLogs.map((log, index) => (

                  <tr
                    key={`${log.timestamp}-${log.level}-${index}`}
                    className="transition-colors hover:bg-slate-800/50"
                  >

                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs text-slate-400">
                      {log.timestamp}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <LogLevelBadge level={log.level} />
                    </td>

                    <td className="min-w-[300px] whitespace-pre-wrap break-words px-6 py-4 font-mono text-xs leading-relaxed text-slate-300">
                      {log.message || '--'}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        <div className="border-t border-slate-800 px-6 py-4 text-xs text-slate-500">
          Read-only log viewer. Timestamps are displayed
          as recorded by the backend logger.
        </div>

      </section>

    </div>
  )
}
