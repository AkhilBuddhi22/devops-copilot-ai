import {
  BrainCircuit,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  Wrench,
  Activity,
  Clock,
  Database,
  CircleHelp,
  Info,
  ListChecks,
} from 'lucide-react'

const priorityStyles = {
  LOW: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  MEDIUM: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  HIGH: 'border-orange-500/30 bg-orange-500/10 text-orange-400',
  CRITICAL: 'border-red-500/30 bg-red-500/10 text-red-400',
}

const coverageStyles = {
  HIGH: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  MEDIUM: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  LOW: 'border-red-500/30 bg-red-500/10 text-red-400',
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

function ReportSection({
  title,
  icon: Icon,
  color = 'text-blue-400',
  children,
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-5">

      <div className="mb-4 flex items-center gap-2">

        <Icon size={20} className={color} />

        <h3 className="font-semibold text-white">
          {title}
        </h3>

      </div>

      {children}

    </section>
  )
}

function ReportList({ items, numbered = false }) {
  if (!Array.isArray(items) || items.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No information reported.
      </p>
    )
  }

  return (
    <div className="space-y-3">

      {items.map((item, index) => (

        <div
          key={`${index}-${item}`}
          className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/50 p-3"
        >

          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-xs font-semibold text-blue-400">

            {numbered ? index + 1 : '•'}

          </span>

          <p className="text-sm leading-relaxed text-slate-300">
            {item}
          </p>

        </div>

      ))}

    </div>
  )
}

function AIAnalysisReport({ report }) {
  if (!report?.analysis) {
    return null
  }

  const analysis = report.analysis
  const evidence = report.evidence_quality || {}

  const priority =
    report.priority || analysis.priority || 'UNKNOWN'

  const coverage =
    report.evidence_coverage ||
    evidence.evidence_coverage ||
    'UNKNOWN'

  const sources = Array.isArray(evidence.available_sources)
    ? evidence.available_sources
    : []

  return (
    <section className="space-y-5 rounded-2xl border border-blue-500/20 bg-slate-900 p-6">

      {/* Report header */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-purple-500/10 p-3">

            <BrainCircuit
              size={26}
              className="text-purple-400"
            />

          </div>

          <div>

            <h2 className="text-xl font-semibold text-white">
              AI Incident Analysis
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Evidence-based investigation and recommendations
            </p>

          </div>

        </div>

        <div className="flex flex-wrap gap-2">

          <span
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              priorityStyles[priority] || fallbackStyle
            }`}
          >
            {priority} Priority
          </span>

          <span
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              coverageStyles[coverage] || fallbackStyle
            }`}
          >
            {coverage} Evidence Coverage
          </span>

        </div>

      </div>

      {/* Report metadata */}

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4 md:grid-cols-3">

        <div>

          <p className="text-xs text-slate-500">
            AI Model
          </p>

          <p className="mt-2 break-all text-sm font-medium text-purple-400">
            {report.model || '--'}
          </p>

        </div>

        <div>

          <p className="flex items-center gap-2 text-xs text-slate-500">

            <Clock size={14} />

            Generated At

          </p>

          <p className="mt-2 text-sm text-slate-300">
            {formatDate(report.generated_at)}
          </p>

        </div>

        <div>

          <p className="text-xs text-slate-500">
            Analysis Type
          </p>

          <p className="mt-2 text-sm text-slate-300">
            {report.analysis_type?.replaceAll('_', ' ') || '--'}
          </p>

        </div>

      </div>

      {/* AI summary */}

      <ReportSection
        title="Executive Summary"
        icon={BrainCircuit}
        color="text-purple-400"
      >

        <p className="text-sm leading-relaxed text-slate-300">
          {analysis.summary || 'No summary available.'}
        </p>

      </ReportSection>

      {/* Evidence sources */}

      <ReportSection
        title="Available Evidence Sources"
        icon={Database}
        color="text-emerald-400"
      >

        <div className="flex flex-wrap gap-3">

          {sources.map((source) => (

            <span
              key={source}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400"
            >

              <ShieldCheck size={15} />

              {source.replaceAll('_', ' ')}

            </span>

          ))}

          {sources.length === 0 && (

            <p className="text-sm text-slate-500">
              No evidence sources reported.
            </p>

          )}

        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Evidence coverage describes available supporting data.
          It does not represent confidence in a root cause.
        </p>

      </ReportSection>

      {/* Observed facts */}

      <ReportSection
        title="Observed Facts"
        icon={ListChecks}
        color="text-emerald-400"
      >

        <ReportList items={analysis.observed_facts} />

      </ReportSection>

      {/* Potential root causes */}

      <ReportSection
        title="Potential Root Causes"
        icon={AlertTriangle}
        color="text-amber-400"
      >

        <ReportList items={analysis.potential_root_causes} />

        <p className="mt-4 text-xs text-amber-400">
          These are hypotheses requiring further investigation,
          not confirmed root causes.
        </p>

      </ReportSection>

      {/* Impact assessment */}

      <ReportSection
        title="Impact Assessment"
        icon={Activity}
        color="text-orange-400"
      >

        <p className="text-sm leading-relaxed text-slate-300">
          {analysis.impact_assessment || 'No assessment available.'}
        </p>

      </ReportSection>

      {/* Troubleshooting */}

      <ReportSection
        title="Recommended Troubleshooting Steps"
        icon={Wrench}
        color="text-blue-400"
      >

        <ReportList
          items={analysis.troubleshooting_steps}
          numbered
        />

      </ReportSection>

      {/* Prevention */}

      <ReportSection
        title="Preventive Recommendations"
        icon={Lightbulb}
        color="text-emerald-400"
      >

        <ReportList
          items={analysis.preventive_recommendations}
        />

      </ReportSection>

      {/* Missing evidence */}

      <ReportSection
        title="Missing Evidence"
        icon={CircleHelp}
        color="text-amber-400"
      >

        <ReportList
          items={[
            ...new Set([
              ...(Array.isArray(evidence.missing_evidence)
                ? evidence.missing_evidence
                : []),
              ...(Array.isArray(analysis.missing_evidence)
                ? analysis.missing_evidence
                : []),
            ]),
          ]}
        />

      </ReportSection>

      {/* Evidence limitations */}

      <ReportSection
        title="Evidence Limitations"
        icon={Info}
        color="text-slate-400"
      >

        <ReportList items={evidence.limitations} />

      </ReportSection>

      {/* Safety disclaimer */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

        <Info
          size={20}
          className="shrink-0 text-blue-400"
        />

        <div>

          <p className="text-sm font-semibold text-blue-400">
            AI-Assisted Investigation
          </p>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            This report reflects evidence available when the analysis
            was generated. Verify AI-generated recommendations before
            taking action. No remediation commands are executed
            automatically.
          </p>

        </div>

      </div>

      {/* Report identifier */}

      <p className="break-all font-mono text-xs text-slate-500">
        Report ID: {report.analysis_id || '--'}
      </p>

    </section>
  )
}

export default AIAnalysisReport