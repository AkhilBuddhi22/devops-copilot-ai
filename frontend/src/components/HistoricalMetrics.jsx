import { PUBLIC_DEMO_MODE } from '../config/demo'
import { useState } from 'react'

import {
  Cpu,
  MemoryStick,
  HardDrive,
  Activity,
  Clock,
  RefreshCw,
  AlertTriangle
} from 'lucide-react'

import ResourceChart from './ResourceChart'

import useMetricsHistory from '../hooks/useMetricsHistory'


const TIME_RANGES = [

  { label: '5 Min', value: 5 },

  { label: '15 Min', value: 15 },

  { label: '30 Min', value: 30 },

  { label: '1 Hour', value: 60 }

]


function HistoricalMetrics() {

  const [rangeMinutes, setRangeMinutes] = useState(15)


  const {
    history,
    loading,
    error,
    lastUpdated
  } = useMetricsHistory(rangeMinutes)


  return (

    <section className="space-y-6">

      {/* Section Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <div className="flex items-center gap-2">

            <Activity className="h-6 w-6 text-blue-400" />

            <h2 className="text-xl font-semibold text-white">

              Historical Performance

            </h2>

          </div>

          <p className="mt-2 text-sm text-slate-400">

            Monitor infrastructure resource utilization over time.

          </p>

        </div>


        {/* Time Range Selector */}

        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">

          {TIME_RANGES.map((range) => (

            <button

              key={range.value}

              type="button"

              aria-pressed={rangeMinutes === range.value}

              onClick={() => setRangeMinutes(range.value)}

              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${

                rangeMinutes === range.value

                  ? 'bg-blue-600 text-white'

                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'

              }`}

            >

              {range.label}

            </button>

          ))}

        </div>

      </div>


      {/* Monitoring Information */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">

        <div className="flex flex-wrap items-center gap-4">

          <div className={`flex items-center gap-2 text-sm ${

            error

              ? 'text-amber-400'

              : loading

                ? 'text-blue-400'

                : 'text-emerald-400'

          }`}>

            <span className={`h-2 w-2 rounded-full ${

              error

                ? 'bg-amber-500'

                : loading

                  ? 'animate-pulse bg-blue-500'

                  : 'animate-pulse bg-emerald-500'

            }`} />

            {error

              ? 'Connection interrupted'

              : loading

                ? 'Connecting'

                : (PUBLIC_DEMO_MODE ? 'Simulated historical monitoring' : 'Live historical monitoring')}

          </div>


          <span className="text-xs text-slate-400">

            {history.length} samples

          </span>


          <span className="text-xs text-slate-400">

            Refresh: 5 seconds

          </span>

        </div>


        {lastUpdated && (

          <div className="flex items-center gap-2 text-xs text-slate-400">

            <Clock className="h-4 w-4" />

            Last updated: {lastUpdated.toLocaleTimeString()}

          </div>

        )}

      </div>


      {/* Loading State */}

      {loading && (

        <div className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-400">

          <RefreshCw className="h-5 w-5 animate-spin" />

          Loading historical system metrics...

        </div>

      )}


      {/* Error State */}

      {error && (

        <div

          role="alert"

          className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-400"

        >

          <AlertTriangle className="h-5 w-5 shrink-0" />

          <div>

            <p className="font-medium">

              Unable to refresh historical metrics

            </p>

            <p className="mt-1 text-xs">

              {error}. Retrying automatically.

              Previously loaded readings may be outdated.

            </p>

          </div>

        </div>

      )}


      {/* Resource Charts */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        <ResourceChart

          title="CPU Utilization"

          description="Processor usage over time"

          data={history}

          dataKey="cpu"

          color="#3b82f6"

          warningThreshold={70}

          criticalThreshold={90}

          icon={Cpu}

        />


        <ResourceChart

          title="Memory Utilization"

          description="Physical RAM consumption over time"

          data={history}

          dataKey="memory"

          color="#a855f7"

          warningThreshold={75}

          criticalThreshold={90}

          icon={MemoryStick}

        />


        <div className="min-w-0 xl:col-span-2">

          <ResourceChart

            title="Disk Utilization"

            description="Storage consumption over time"

            data={history}

            dataKey="disk"

            color="#10b981"

            warningThreshold={80}

            criticalThreshold={95}

            icon={HardDrive}

          />

        </div>

      </div>

    </section>

  )

}


export default HistoricalMetrics
