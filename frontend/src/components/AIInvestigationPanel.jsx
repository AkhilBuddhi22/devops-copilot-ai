import {
  BrainCircuit,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Info,
  X,
} from 'lucide-react'

import { PUBLIC_DEMO_MODE } from '../config/demo'
import useAIAnalysis from '../hooks/useAIAnalysis'
import AnalysisHistory from './AnalysisHistory'
import AIAnalysisReport from './AIAnalysisReport'

function AIInvestigationPanel({ incidentId }) {
  const {
    history,
    selectedReport,
    selectedAnalysisId,
    loading,
    generating,
    error,
    generationError,
    successMessage,
    refreshHistory,
    selectAnalysis,
    runAnalysis,
    clearMessages,
  } = useAIAnalysis(incidentId)

  function handleGenerateAnalysis() {
    if (PUBLIC_DEMO_MODE || !incidentId || generating || loading) {
      return
    }

    const confirmed = window.confirm(
      'Generate a new AI investigation?\n\n' +
      'System metrics, incident information, process names, ' +
      'process IDs and evidence metadata may be sent to Gemini AI.\n\n' +
      'This request may consume Gemini API quota or incur charges ' +
      'depending on your billing configuration.\n\n' +
      'No remediation commands will be executed automatically.'
    )

    if (confirmed) {
      void runAnalysis()
    }
  }

  if (!incidentId) {
    return null
  }

  return (
    <div className="space-y-6">

      {/* AI investigation header */}

      <section className="rounded-2xl border border-purple-500/20 bg-slate-900 p-6">

        <div className="flex flex-wrap items-start justify-between gap-5">

          <div className="flex items-start gap-4">

            <div className="rounded-xl bg-purple-500/10 p-3">

              <BrainCircuit
                size={28}
                className="text-purple-400"
              />

            </div>

            <div>

              <p className="text-xs font-semibold uppercase tracking-wider text-purple-400">
                Intelligent Incident Management
              </p>

              <h2 className="mt-2 text-xl font-semibold text-white">
                AI-Powered Investigation
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                Investigate infrastructure incidents using
                historical metrics, live process information,
                incident logs and Gemini AI.
              </p>

            </div>

          </div>

          {/* Generate analysis button */}

          <button
            type="button"
            onClick={handleGenerateAnalysis}
            disabled={PUBLIC_DEMO_MODE || generating || loading}
            title={PUBLIC_DEMO_MODE ? 'Unavailable in public demo mode' : undefined}
            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {generating ? (

              <RefreshCw
                size={18}
                className="animate-spin"
              />

            ) : (

              <Sparkles size={18} />

            )}

            {PUBLIC_DEMO_MODE
              ? 'AI Generation Disabled (Demo)'
              : generating
                ? 'Generating Analysis...'
                : 'Generate AI Analysis'}

          </button>

        </div>

        {/* Investigation capabilities */}

        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Saved Investigations
            </p>

            <p className="mt-2 text-2xl font-semibold text-white">
              {loading ? '--' : history.length}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Investigation Method
            </p>

            <p className="mt-2 text-sm font-semibold text-purple-400">
              {PUBLIC_DEMO_MODE ? 'Synthetic Sample Reports' : 'Evidence-Based AI'}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs text-slate-500">
              Remediation Mode
            </p>

            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-emerald-400">

              <ShieldCheck size={16} />

              Human Approval Required

            </p>

          </div>

        </div>

        {/* Information notice */}

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

          <Info
            size={19}
            className="shrink-0 text-blue-400"
          />

          <p className="text-xs leading-relaxed text-slate-400">
            {PUBLIC_DEMO_MODE
              ? 'Explore prewritten sample investigations. All evidence and recommendations are illustrative. No Gemini API requests are made in public demo mode.'
              : 'Viewing saved investigations does not trigger additional Gemini API requests. New analyses are generated only after explicit confirmation. AI recommendations should be verified before use.'}
          </p>

        </div>

        {/* Generation loading state */}

        {generating && (

          <div
            role="status"
            className="mt-5 flex items-start gap-3 rounded-xl border border-purple-500/20 bg-purple-500/10 p-4"
          >

            <RefreshCw
              size={22}
              className="shrink-0 animate-spin text-purple-400"
            />

            <div>

              <p className="text-sm font-semibold text-purple-400">
                AI investigation in progress
              </p>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                The backend is collecting evidence,
                requesting an AI investigation and saving
                the generated report.
                Please wait for the request to complete.
              </p>

            </div>

          </div>

        )}

        {/* Generation error */}

        {generationError && (

          <div
            role="alert"
            className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
          >

            <div className="flex items-start gap-3">

              <AlertTriangle
                size={20}
                className="shrink-0 text-red-400"
              />

              <div>

                <p className="text-sm font-semibold text-red-400">
                  AI Analysis Failed
                </p>

                <p className="mt-2 text-sm text-slate-300">
                  {generationError}
                </p>

              </div>

            </div>

            <button
              type="button"
              onClick={clearMessages}
              aria-label="Dismiss error"
              className="text-slate-400 hover:text-white"
            >

              <X size={18} />

            </button>

          </div>

        )}

        {/* Generation success */}

        {successMessage && (

          <div
            role="status"
            className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4"
          >

            <div className="flex items-start gap-3">

              <CheckCircle2
                size={20}
                className="shrink-0 text-emerald-400"
              />

              <p className="text-sm text-emerald-400">
                {successMessage}
              </p>

            </div>

            <button
              type="button"
              onClick={clearMessages}
              aria-label="Dismiss success message"
              className="text-slate-400 hover:text-white"
            >

              <X size={18} />

            </button>

          </div>

        )}

      </section>

      {/* Saved analysis history */}

      <AnalysisHistory
        analyses={history}
        loading={loading}
        error={error}
        selectedAnalysisId={selectedAnalysisId}
        onSelectAnalysis={selectAnalysis}
        onRefresh={
          generating ? undefined : refreshHistory
        }
      />

      {/* Selected AI investigation report */}

      {selectedReport && (

        <AIAnalysisReport
          report={selectedReport}
        />

      )}

    </div>
  )
}

export default AIInvestigationPanel
