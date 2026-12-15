import {
  History,
  BrainCircuit,
  Clock,
  Eye,
  RefreshCw,
  Inbox,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

const priorityStyles = {
  LOW: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  MEDIUM: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  HIGH: 'border-orange-500/30 bg-orange-500/10 text-orange-400',
  CRITICAL: 'border-red-500/30 bg-red-500/10 text-red-400',
}

const fallbackStyle =
  'border-slate-700 bg-slate-800 text-slate-400'

function formatDate(timestamp) {
  if (!timestamp) return '--'

  const date = new Date(timestamp)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleString()
}

function AnalysisHistory({
  analyses = [],
  loading = false,
  error = null,
  selectedAnalysisId = null,
  onSelectAnalysis,
  onRefresh,
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      {/* History heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-purple-500/10 p-3">

            <History
              size={23}
              className="text-purple-400"
            />

          </div>

          <div>

            <h2 className="text-lg font-semibold text-white">
              AI Analysis History
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Review previously generated incident investigations.
            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || !onRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={15}
            className={loading ? 'animate-spin' : ''}
          />

          Refresh History

        </button>

      </div>

      {/* Error message */}

      {error && (

        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >

          <AlertTriangle size={19} className="shrink-0" />

          <div>

            <p className="font-semibold">
              Unable to retrieve analysis history
            </p>

            <p className="mt-1">{error}</p>

          </div>

        </div>

      )}

      {/* Loading state */}

      {loading ? (

        <div className="flex min-h-48 flex-col items-center justify-center">

          <RefreshCw
            size={30}
            className="animate-spin text-purple-400"
          />

          <p className="mt-4 text-sm text-slate-400">
            Loading saved AI reports...
          </p>

        </div>

      ) : analyses.length === 0 && !error ? (

        /* Empty history */

        <div className="flex min-h-48 flex-col items-center justify-center text-center">

          <Inbox size={44} className="text-slate-600" />

          <h3 className="mt-4 font-medium text-white">
            No AI analyses available
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Generate an AI analysis to begin investigating this incident.
          </p>

        </div>

      ) : (

        /* Saved analysis records */

        <div className="mt-5 space-y-3">

          {analyses.map((report, index) => {
            const isSelected =
              selectedAnalysisId === report.analysis_id

            const priority =
              report.priority ||
              report.analysis?.priority ||
              'UNKNOWN'

            return (
              <div
                key={report.analysis_id}
                className={`rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-blue-500/40 bg-blue-500/5'
                    : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                }`}
              >

                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div className="flex items-start gap-3">

                    <div className="rounded-lg bg-purple-500/10 p-2.5">

                      <BrainCircuit
                        size={20}
                        className="text-purple-400"
                      />

                    </div>

                    <div>

                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className="font-medium text-white">
                          Incident Analysis
                        </h3>

                        {index === 0 && (

                          <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400">
                            Latest
                          </span>

                        )}

                      </div>

                      <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">

                        <Clock size={13} />

                        {formatDate(report.generated_at)}

                      </p>

                      <p className="mt-2 break-all text-xs text-purple-400">
                        {report.model || '--'}
                      </p>

                    </div>

                  </div>

                  <div className="flex flex-wrap items-center gap-2">

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        priorityStyles[priority] || fallbackStyle
                      }`}
                    >

                      {priority} Priority

                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectAnalysis?.(report)}
                      disabled={!onSelectAnalysis}
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                        isSelected
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                          : 'border-blue-500/20 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20'
                      }`}
                    >

                      {isSelected ? (
                        <CheckCircle2 size={15} />
                      ) : (
                        <Eye size={15} />
                      )}

                      {isSelected
                        ? 'Viewing Report'
                        : 'View Report'}

                    </button>

                  </div>

                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-400">

                  {report.analysis?.summary ||
                    'No summary available.'}

                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">

                  <p className="break-all font-mono text-xs text-slate-500">

                    {report.analysis_id}

                  </p>

                  <span className="text-xs text-slate-400">

                    Evidence Coverage:{' '}

                    <span className="font-medium text-slate-300">

                      {report.evidence_coverage || 'UNKNOWN'}

                    </span>

                  </span>

                </div>

              </div>
            )
          })}

        </div>

      )}

      {/* History footer */}

      <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-500">

        {analyses.length} saved AI analysis report(s)

      </div>

    </section>
  )
}

export default AnalysisHistory