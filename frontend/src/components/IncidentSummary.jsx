import {
  Activity,
  CircleAlert,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

function IncidentSummary({ summary, loading = false }) {
  const cards = [
    {
      title: 'Total Incidents',
      value: summary?.total_incidents,
      description: 'All recorded incidents',
      icon: Activity,
      iconColor: 'text-blue-400',
      iconBackground: 'bg-blue-500/10',
    },
    {
      title: 'Open Incidents',
      value: summary?.open_incidents,
      description: 'Currently active incidents',
      icon: CircleAlert,
      iconColor: 'text-orange-400',
      iconBackground: 'bg-orange-500/10',
    },
    {
      title: 'Critical Incidents',
      value: summary?.critical_incidents,
      description: 'Require immediate attention',
      icon: AlertOctagon,
      iconColor: 'text-red-400',
      iconBackground: 'bg-red-500/10',
    },
    {
      title: 'Warning Incidents',
      value: summary?.warning_incidents,
      description: 'Require investigation',
      icon: AlertTriangle,
      iconColor: 'text-amber-400',
      iconBackground: 'bg-amber-500/10',
    },
    {
      title: 'Resolved Incidents',
      value: summary?.resolved_incidents,
      description: 'Successfully resolved incidents',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
      iconBackground: 'bg-emerald-500/10',
    },
  ]

  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold text-white">
        Incident Overview
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">

        {cards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition-colors hover:border-slate-700"
            >
              <div className="flex items-center justify-between">

                <div
                  className={`rounded-xl p-3 ${card.iconBackground}`}
                >
                  <Icon
                    size={22}
                    className={card.iconColor}
                  />
                </div>

                <span className="text-xs text-slate-500">
                  Incidents
                </span>

              </div>

              <p className="mt-5 text-sm text-slate-400">
                {card.title}
              </p>

              {loading ? (
                <div className="mt-3 h-9 w-16 animate-pulse rounded-lg bg-slate-800" />
              ) : (
                <h3 className="mt-2 text-3xl font-bold text-white">
                  {card.value ?? '--'}
                </h3>
              )}

              <p className="mt-3 text-xs text-slate-500">
                {card.description}
              </p>

            </div>
          )
        })}

      </div>
    </section>
  )
}

export default IncidentSummary