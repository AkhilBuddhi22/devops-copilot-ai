import { PUBLIC_DEMO_MODE } from '../config/demo'
import {
  Activity,
  HeartPulse,
  RefreshCw,
  Clock,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  CircleHelp,
  Timer,
  Server,
  ShieldCheck,
  History,
  TrendingUp,
  Info,
} from 'lucide-react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'

import useApplicationHealth from '../hooks/useApplicationHealth'

// ==========================================
// APPLICATION STATUS CONFIGURATION
// ==========================================

const statusConfig = {
  HEALTHY: {
    icon: CheckCircle2,
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  },

  WARNING: {
    icon: AlertTriangle,
    style: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  },

  DOWN: {
    icon: XCircle,
    style: 'border-red-500/30 bg-red-500/10 text-red-400',
  },

  UNKNOWN: {
    icon: CircleHelp,
    style: 'border-slate-700 bg-slate-800 text-slate-400',
  },
}

// ==========================================
// FORMATTING HELPERS
// ==========================================

function formatLatency(value) {
  return Number.isFinite(value)
    ? `${value.toFixed(2)} ms`
    : '--'
}

function formatPercentage(value) {
  return Number.isFinite(value)
    ? `${value.toFixed(2)}%`
    : '--'
}

function formatDate(value) {
  if (!value) return '--'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleString()
}

function formatTime(value) {
  if (!value) return '--'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleTimeString()
}

// ==========================================
// REUSABLE HEALTH STATUS BADGE
// ==========================================

function HealthStatusBadge({ status }) {
  const config =
    statusConfig[status] ||
    statusConfig.UNKNOWN

  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${config.style}`}
    >
      <Icon size={15} />

      {status || 'UNKNOWN'}

    </span>
  )
}

// ==========================================
// REUSABLE STATISTICS CARD
// ==========================================

function HealthCard({
  icon: Icon,
  title,
  value,
  description,
  iconStyle = 'bg-blue-500/10 text-blue-400',
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-medium text-slate-400">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${iconStyle}`}>
          <Icon size={22} />
        </div>

      </div>

      <div className="mt-4 text-2xl font-bold text-white">
        {value}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        {description}
      </p>

    </div>
  )
}

// ==========================================
// APPLICATION HEALTH DASHBOARD
// ==========================================

function ApplicationHealth() {

  const {
    application,
    history,
    statistics,
    currentStatus,
    loading,
    refreshing,
    error,
    lastUpdated,
    refresh,
    refreshInterval,
    historyLimit,
  } = useApplicationHealth()

  const chartData = history.map((check) => ({
    id: check.check_id,

    time: formatTime(check.timestamp),

    responseTime:
      check.status === 'DOWN'
        ? null
        : check.response_time_ms,
  }))

  const recentChecks = [...history].reverse()

  const hasLatencyData = chartData.some(
    (check) => Number.isFinite(check.responseTime)
  )

  return (
    <div className="space-y-8">

      {/* =====================================
          PAGE HEADER
      ====================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="text-sm font-medium text-blue-400">
            Service Observability
          </p>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Application Health
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor service availability, HTTP responses,
            application latency and recent health checks.
          </p>

        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm font-medium text-blue-400 hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={refreshing ? 'animate-spin' : ''}
          />

          Refresh Health

        </button>

      </div>

      {/* =====================================
          MONITORING INFORMATION
      ====================================== */}

      <section className="flex items-start gap-3 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">

        <Info
          size={22}
          className="shrink-0 text-blue-400"
        />

        <div>

          <h2 className="font-semibold text-blue-400">
            {PUBLIC_DEMO_MODE ? 'Session-Based Simulated Application Monitoring' : 'Session-Based Application Monitoring'}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Health checks repeat approximately every{' '}
            {refreshInterval / 1000} seconds after each
            request completes. Availability and latency
            statistics describe observations collected
            during the current page session.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            The latest {historyLimit} observations are
            retained. History and statistics reset when
            this page is closed or reloaded.
          </p>

        </div>

      </section>

      {/* =====================================
          MONITORING STATUS
      ====================================== */}

      {loading ? (

        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-400"
        >

          <RefreshCw
            size={18}
            className="animate-spin"
          />

          Retrieving application health...

        </div>

      ) : error ? (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >

          <AlertTriangle
            size={20}
            className="shrink-0"
          />

          <div>

            <p className="font-semibold">
              Monitoring unavailable
            </p>

            <p className="mt-1">
              {error}
            </p>

            <p className="mt-2 text-xs">
              The current application status cannot be
              confirmed. Previous observations are preserved.
            </p>

          </div>

        </div>

      ) : (

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

          <div className="flex items-center gap-2 text-sm text-emerald-400">

            <Activity size={18} />

            {PUBLIC_DEMO_MODE ? 'Simulated application monitoring active' : 'Application monitoring active'}

          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">

            <Clock size={15} />

            Last updated: {formatTime(lastUpdated)}

          </div>

        </div>

      )}

      {/* =====================================
          PRIMARY HEALTH STATISTICS
      ====================================== */}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

        <HealthCard
          icon={HeartPulse}
          title="Service Status"
          value={
            <HealthStatusBadge status={currentStatus} />
          }
          description={
            error
              ? 'Current service status is unknown.'
              : application?.message ||
                'Waiting for the first health check.'
          }
          iconStyle="bg-emerald-500/10 text-emerald-400"
        />

        <HealthCard
          icon={Timer}
          title="Response Time"
          value={
            error
              ? '--'
              : formatLatency(
                  application?.response_time_ms
                )
          }
          description="Latest measured HTTP response latency."
          iconStyle="bg-purple-500/10 text-purple-400"
        />

        <HealthCard
          icon={Globe}
          title="HTTP Status"
          value={
            error
              ? '--'
              : application?.status_code ?? '--'
          }
          description="HTTP response code from the monitored endpoint."
        />

        <HealthCard
          icon={ShieldCheck}
          title="Session Availability"
          value={formatPercentage(statistics.availability)}
          description="Percentage of valid observations classified as healthy or warning."
          iconStyle="bg-emerald-500/10 text-emerald-400"
        />

        <HealthCard
          icon={Activity}
          title="Total Health Checks"
          value={statistics.totalChecks}
          description="Valid health observations during this session."
        />

        <HealthCard
          icon={XCircle}
          title="Failed Health Checks"
          value={statistics.failedChecks}
          description="Confirmed DOWN observations during this session."
          iconStyle="bg-red-500/10 text-red-400"
        />

      </section>

      {/* =====================================
          APPLICATION DETAILS
      ====================================== */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3">

            <Server
              size={23}
              className="text-blue-400"
            />

          </div>

          <div>

            <h2 className="text-lg font-semibold text-white">
              Monitored Application
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Service configuration and latest observation.
            </p>

          </div>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Application Name
            </p>

            <p className="mt-2 font-medium text-white">
              {application?.application || '--'}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Monitored Endpoint
            </p>

            <p className="mt-2 break-all font-mono text-sm text-blue-400">
              {application?.url || '--'}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Last Valid Health Check
            </p>

            <p className="mt-2 text-sm text-white">
              {formatDate(application?.timestamp)}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Monitoring Interval
            </p>

            <p className="mt-2 text-sm text-white">
              {refreshInterval / 1000} seconds after completion
            </p>

          </div>

        </div>

      </section>

      {/* =====================================
          SESSION CHECK STATISTICS
      ====================================== */}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">

        <HealthCard
          icon={CheckCircle2}
          title="Healthy Checks"
          value={statistics.healthyChecks}
          description="Successful responses below the warning threshold."
          iconStyle="bg-emerald-500/10 text-emerald-400"
        />

        <HealthCard
          icon={AlertTriangle}
          title="Warning Checks"
          value={statistics.warningChecks}
          description="Available responses with elevated latency."
          iconStyle="bg-amber-500/10 text-amber-400"
        />

        <HealthCard
          icon={CircleHelp}
          title="Monitoring Errors"
          value={statistics.monitoringErrors}
          description="Monitoring failures excluded from availability calculations."
          iconStyle="bg-orange-500/10 text-orange-400"
        />

      </section>

      {/* =====================================
          RESPONSE TIME CHART
      ====================================== */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-purple-500/10 p-3">

            <TrendingUp
              size={23}
              className="text-purple-400"
            />

          </div>

          <div>

            <h2 className="text-lg font-semibold text-white">
              Response Time Trend
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Response latency from recent available observations.
            </p>

          </div>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-xl bg-slate-950/60 p-4">

            <p className="text-xs text-slate-500">
              Average Response Time
            </p>

            <p className="mt-2 text-xl font-semibold text-purple-400">
              {formatLatency(
                statistics.averageResponseTime
              )}
            </p>

          </div>

          <div className="rounded-xl bg-slate-950/60 p-4">

            <p className="text-xs text-slate-500">
              Minimum Response Time
            </p>

            <p className="mt-2 text-xl font-semibold text-emerald-400">
              {formatLatency(
                statistics.minimumResponseTime
              )}
            </p>

          </div>

          <div className="rounded-xl bg-slate-950/60 p-4">

            <p className="text-xs text-slate-500">
              Maximum Response Time
            </p>

            <p className="mt-2 text-xl font-semibold text-amber-400">
              {formatLatency(
                statistics.maximumResponseTime
              )}
            </p>

          </div>

        </div>

        {hasLatencyData ? (

          <div className="mt-8 h-80 w-full min-w-0">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <LineChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 20,
                  bottom: 5,
                  left: 5,
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1e293b"
                />

                <XAxis
                  dataKey="time"
                  stroke="#64748b"
                  tick={{ fontSize: 11 }}
                  minTickGap={25}
                />

                <YAxis
                  stroke="#64748b"
                  tick={{ fontSize: 11 }}
                  unit=" ms"
                  domain={[0, 'auto']}
                  width={75}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                  }}
                  labelStyle={{
                    color: '#cbd5e1',
                  }}
                  formatter={(value) => [
                    formatLatency(value),
                    'Response Time',
                  ]}
                />

                <ReferenceLine
                  y={500}
                  stroke="#f59e0b"
                  strokeDasharray="5 5"
                  ifOverflow="hidden"
                />

                <Line
                  type="monotone"
                  dataKey="responseTime"
                  name="Response Time"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        ) : (

          <div className="flex min-h-64 flex-col items-center justify-center">

            <Activity
              size={40}
              className="text-slate-600"
            />

            <p className="mt-4 text-sm text-slate-400">
              No response time observations available.
            </p>

          </div>

        )}

        <p className="mt-4 text-xs text-slate-500">
          Warning threshold: 500 ms. Failed application
          checks are excluded from latency statistics.
        </p>

      </section>

      {/* =====================================
          HEALTH CHECK HISTORY
      ====================================== */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-500/10 p-3">

              <History
                size={23}
                className="text-blue-400"
              />

            </div>

            <div>

              <h2 className="text-lg font-semibold text-white">
                Recent Health Check History
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Latest valid observations, newest first.
              </p>

            </div>

          </div>

          <span className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-400">

            {history.length} / {historyLimit} observations

          </span>

        </div>

        {recentChecks.length === 0 ? (

          <div className="flex min-h-40 items-center justify-center text-sm text-slate-400">

            No health check history available.

          </div>

        ) : (

          <div className="mt-6 max-h-96 overflow-auto">

            <table className="w-full min-w-[750px] text-left text-sm">

              <thead className="sticky top-0 bg-slate-900 text-xs text-slate-500">

                <tr className="border-b border-slate-800">

                  <th className="px-4 py-4">
                    Timestamp
                  </th>

                  <th className="px-4 py-4">
                    Status
                  </th>

                  <th className="px-4 py-4">
                    HTTP Code
                  </th>

                  <th className="px-4 py-4">
                    Response Time
                  </th>

                  <th className="px-4 py-4">
                    Message
                  </th>

                </tr>

              </thead>

              <tbody>

                {recentChecks.map((check) => (

                  <tr
                    key={check.check_id}
                    className="border-b border-slate-800/70 hover:bg-slate-800/30"
                  >

                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-400">

                      {formatDate(check.timestamp)}

                    </td>

                    <td className="px-4 py-4">

                      <HealthStatusBadge
                        status={check.status}
                      />

                    </td>

                    <td className="px-4 py-4 font-mono text-slate-300">

                      {check.status_code ?? '--'}

                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-300">

                      {formatLatency(
                        check.response_time_ms
                      )}

                    </td>

                    <td className="px-4 py-4 text-xs text-slate-400">

                      {check.message || '--'}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

    </div>
  )
}

export default ApplicationHealth
