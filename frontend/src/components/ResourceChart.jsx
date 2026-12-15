import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts'

import { Activity } from 'lucide-react'


function formatTime(timestamp) {

  return new Date(timestamp).toLocaleTimeString(
    [],
    {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }
  )

}


function ChartTooltip({ active, payload, label }) {

  if (!active || !payload?.length) {
    return null
  }

  return (

    <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl">

      <p className="mb-2 text-xs text-slate-400">

        {new Date(label).toLocaleString()}

      </p>

      {payload.map((entry) => (

        <p
          key={entry.dataKey}
          className="text-sm font-semibold"
          style={{ color: entry.color }}
        >

          {entry.name}: {Number(entry.value).toFixed(1)}%

        </p>

      ))}

    </div>

  )

}


function ResourceChart({

  title,

  description,

  data = [],

  dataKey,

  color = '#3b82f6',

  warningThreshold = 70,

  criticalThreshold = 90,

  icon: Icon = Activity

}) {

  const latestValue = data.at(-1)?.[dataKey]

  const hasValue =
    typeof latestValue === 'number' &&
    Number.isFinite(latestValue)


  const status = !hasValue

    ? 'Unavailable'

    : latestValue >= criticalThreshold

      ? 'Critical'

      : latestValue >= warningThreshold

        ? 'Warning'

        : 'Normal'


  const statusStyles = {

    Normal: 'bg-emerald-500/10 text-emerald-400',

    Warning: 'bg-amber-500/10 text-amber-400',

    Critical: 'bg-red-500/10 text-red-400',

    Unavailable: 'bg-slate-500/10 text-slate-400'

  }


  return (

    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">

      {/* Chart Header */}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-center gap-3">

          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color}20` }}
          >

            <Icon
              className="h-5 w-5"
              style={{ color }}
            />

          </div>

          <div>

            <h3 className="font-semibold text-white">
              {title}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {description}
            </p>

          </div>

        </div>


        <div className="text-right">

          <p className="text-2xl font-bold text-white">

            {hasValue
              ? `${latestValue.toFixed(1)}%`
              : '--'}

          </p>

          <span
            className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs ${statusStyles[status]}`}
          >

            {status}

          </span>

        </div>

      </div>


      {/* Historical Chart */}

      {data.length === 0 ? (

        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700">

          <Activity className="mb-3 h-9 w-9 text-slate-600" />

          <p className="text-sm text-slate-400">
            No historical metrics available
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Waiting for the next collection cycle
          </p>

        </div>

      ) : (

        <div className="h-64 w-full">

          <ResponsiveContainer
            width="100%"
            height="100%"
          >

            <LineChart
              data={data}
              margin={{
                top: 10,
                right: 15,
                left: 0,
                bottom: 5
              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={formatTime}
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={35}
              />

              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value) => `${value}%`}
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={45}
              />

              <Tooltip
                content={<ChartTooltip />}
              />

              <ReferenceLine
                y={warningThreshold}
                stroke="#f59e0b"
                strokeDasharray="5 5"
              />

              <ReferenceLine
                y={criticalThreshold}
                stroke="#ef4444"
                strokeDasharray="5 5"
              />

              <Line
                type="linear"
                dataKey={dataKey}
                name={title}
                stroke={color}
                strokeWidth={2.5}
                dot={data.length === 1}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
                connectNulls={false}
              />

            </LineChart>

          </ResponsiveContainer>

        </div>

      )}


      {/* Chart Footer */}

      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400">

        <div className="flex items-center gap-2">

          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
          />

          Utilization

        </div>

        <div className="flex items-center gap-2">

          <span className="h-2 w-2 rounded-full bg-amber-500" />

          Warning: {warningThreshold}%

        </div>

        <div className="flex items-center gap-2">

          <span className="h-2 w-2 rounded-full bg-red-500" />

          Critical: {criticalThreshold}%

        </div>

        <span className="sm:ml-auto">

          {data.length} samples

        </span>

      </div>

    </section>

  )

}


export default ResourceChart