import {
  Cpu,
  MemoryStick,
  HardDrive,
  Activity,
  AlertTriangle,
  BrainCircuit,
  Server,
  Clock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'

import MetricCard from '../components/MetricCard'
import useDashboardData from '../hooks/useDashboardData'

function Dashboard() {
  const {
    metrics,
    incidents,
    analyses,
    application,
    loading,
    error,
    lastUpdated,
  } = useDashboardData()

  const cpu = metrics?.metrics?.cpu
  const memory = metrics?.metrics?.memory
  const disk = metrics?.metrics?.disk

  const applicationStatus =
    application?.status || 'Unknown'

  const applicationColors = {
    HEALTHY: 'text-emerald-400',
    WARNING: 'text-amber-400',
    DOWN: 'text-red-400',
  }

  const applicationColor =
    applicationColors[applicationStatus] ||
    'text-slate-400'

  return (
    <div className="space-y-8">

      {/* Page heading */}

      <div>

        <div className="flex items-center gap-2 text-sm text-blue-400">

          <Activity size={16} />

          Infrastructure Overview

        </div>

        <h1 className="mt-2 text-3xl font-bold text-white">
          Overview Dashboard
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Monitor system performance, detect incidents and
          explore AI-powered troubleshooting recommendations.
        </p>

      </div>

      {/* Dashboard connection status */}

      {loading ? (

        <div className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

          <RefreshCw className="h-5 w-5 shrink-0 animate-spin text-blue-400" />

          <p className="text-sm text-blue-400">
            Loading live infrastructure metrics...
          </p>

        </div>

      ) : error ? (

        <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />

          <p className="text-sm text-amber-400">
            {error}. Retrying automatically.
          </p>

        </div>

      ) : (

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

          <div className="flex items-center gap-3">

            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />

            <p className="text-sm text-emerald-400">
              Live monitoring active. Refreshes automatically.
            </p>

          </div>

          {lastUpdated && (

            <div className="flex items-center gap-2 text-xs text-slate-400">

              <Clock size={14} />

              Last updated: {lastUpdated.toLocaleTimeString()}

            </div>

          )}

        </div>

      )}

      {/* Resource monitoring cards */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-white">
          System Resources
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

          <MetricCard
            title="CPU Utilization"
            value={cpu?.usage_percent ?? null}
            status={cpu?.status || 'UNKNOWN'}
            icon={Cpu}
            description="Processor resource utilization"
          />

          <MetricCard
            title="Memory Utilization"
            value={memory?.usage_percent ?? null}
            status={memory?.status || 'UNKNOWN'}
            icon={MemoryStick}
            description="Physical memory consumption"
          />

          <MetricCard
            title="Disk Utilization"
            value={disk?.usage_percent ?? null}
            status={disk?.status || 'UNKNOWN'}
            icon={HardDrive}
            description="System storage utilization"
          />

        </div>

      </section>

      {/* Monitoring summary */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-white">
          Monitoring Summary
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

          {/* Open incidents */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

            <AlertTriangle className="mb-4 h-7 w-7 text-amber-400" />

            <p className="text-sm text-slate-400">
              Open Incidents
            </p>

            <h3 className="mt-2 text-3xl font-bold text-white">
              {incidents?.open_incidents ?? '--'}
            </h3>

            <div className="mt-4 flex flex-wrap gap-3 text-xs">

              <span className="text-red-400">
                Critical: {incidents?.critical_incidents ?? '--'}
              </span>

              <span className="text-amber-400">
                Warning: {incidents?.warning_incidents ?? '--'}
              </span>

            </div>

          </div>

          {/* AI analysis statistics */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

            <BrainCircuit className="mb-4 h-7 w-7 text-purple-400" />

            <p className="text-sm text-slate-400">
              AI Analyses
            </p>

            <h3 className="mt-2 text-3xl font-bold text-white">
              {analyses?.total_analyses ?? '--'}
            </h3>

            <p className="mt-4 text-xs text-slate-500">
              Analyzed incidents: {analyses?.analyzed_incidents ?? '--'}
            </p>

          </div>

          {/* Application health */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

            <Server className="mb-4 h-7 w-7 text-blue-400" />

            <p className="text-sm text-slate-400">
              Application Health
            </p>

            <h3 className={`mt-2 text-xl font-bold ${applicationColor}`}>
              {applicationStatus}
            </h3>

            <p className="mt-4 text-xs text-slate-500">

              Response time: {
                typeof application?.response_time_ms === 'number'
                  ? `${application.response_time_ms.toFixed(1)} ms`
                  : '--'
              }

            </p>

          </div>

        </div>

      </section>

      {/* Historical chart placeholder */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <h2 className="text-lg font-semibold text-white">
          Resource Utilization Trends
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Historical CPU, memory and disk performance
        </p>

        <div className="flex h-64 flex-col items-center justify-center">

          <Activity className="mb-4 h-12 w-12 text-slate-700" />

          <p className="text-sm text-slate-400">
            Historical charts coming in Day 9
          </p>

        </div>

      </section>

    </div>
  )
}

export default Dashboard