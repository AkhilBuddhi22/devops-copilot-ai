import { PUBLIC_DEMO_MODE } from '../config/demo'
import { useState } from 'react'

import {
  BrainCircuit,
  RefreshCw,
  Search,
  Filter,
  Clock,
  ShieldCheck,
  FileText,
  Target,
  AlertTriangle,
  Info,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import useAnalysisCenter from '../hooks/useAnalysisCenter'
import AnalysisHistory from '../components/AnalysisHistory'
import AIAnalysisReport from '../components/AIAnalysisReport'

// ==========================================
// CONFIGURATION
// ==========================================

const PRIORITIES = [
  'ALL',
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]

const priorityCards = [
  {
    label: 'Low Priority',
    key: 'low_priority',
    color: 'text-emerald-400',
  },
  {
    label: 'Medium Priority',
    key: 'medium_priority',
    color: 'text-amber-400',
  },
  {
    label: 'High Priority',
    key: 'high_priority',
    color: 'text-orange-400',
  },
  {
    label: 'Critical Priority',
    key: 'critical_priority',
    color: 'text-red-400',
  },
]

// ==========================================
// STATISTICS CARD
// ==========================================

function StatisticsCard({
  title,
  value,
  icon: Icon,
  color,
  description,
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

      <Icon
        size={26}
        className={`mb-4 ${color}`}
        aria-hidden="true"
      />

      <p className="text-sm text-slate-400">
        {title}
      </p>

      <p className={`mt-2 text-3xl font-bold ${color}`}>
        {value ?? '--'}
      </p>

      {description && (
        <p className="mt-3 text-xs text-slate-500">
          {description}
        </p>
      )}

    </div>
  )
}

// ==========================================
// AI ANALYSIS PAGE
// ==========================================

function AIAnalysis() {
  const {
    analyses,
    statistics,
    selectedReport,
    selectedAnalysisId,
    loading,
    error,
    lastUpdated,
    refresh,
    selectAnalysis,
  } = useAnalysisCenter()

  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('ALL')

  // ==========================================
  // SEARCH AND FILTER INVESTIGATIONS
  // ==========================================

  const normalizedSearch = search.trim().toLowerCase()

  const filteredAnalyses = analyses.filter((report) => {
    const reportPriority =
      report.priority ||
      report.analysis?.priority ||
      'UNKNOWN'

    const matchesPriority =
      priority === 'ALL' ||
      reportPriority === priority

    const searchableText = [
      report.analysis_id,
      report.incident_id,
      report.model,
      report.analysis_type,
      reportPriority,
      report.evidence_coverage,
      report.analysis?.summary,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      searchableText.includes(normalizedSearch)

    return matchesPriority && matchesSearch
  })

  const hasActiveFilters =
    normalizedSearch !== '' || priority !== 'ALL'

  const visibleSelectedReport =
    filteredAnalyses.some(
      (report) =>
        report.analysis_id === selectedAnalysisId
    )
      ? selectedReport
      : null

  function resetFilters() {
    setSearch('')
    setPriority('ALL')
  }

  return (
    <div className="space-y-8">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <div className="flex items-center gap-2 text-sm text-purple-400">

            <BrainCircuit size={17} />

            Intelligent Incident Investigation

          </div>

          <h1 className="mt-2 text-3xl font-bold text-white">
            AI Investigation Center
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Explore saved AI investigations, supporting
            evidence and incident troubleshooting recommendations.
          </p>

        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />

          Refresh Investigations

        </button>

      </div>

      {/* INFORMATION NOTICE */}

      <div className="flex items-start gap-3 rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">

        <ShieldCheck
          size={22}
          className="shrink-0 text-purple-400"
        />

        <div>

          <p className="text-sm font-semibold text-purple-400">
            {PUBLIC_DEMO_MODE ? 'Sample AI Investigations' : 'Evidence-Based AI Investigations'}
          </p>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {PUBLIC_DEMO_MODE ? (
              'Explore prewritten sample investigations. All evidence is synthetic and no Gemini API requests are made.'
            ) : (
              <>
                Viewing saved investigations does not trigger
            new Gemini API requests. To generate a new
            investigation, visit the{' '}

            <Link
              to="/incidents"
              className="font-medium text-blue-400 hover:underline"
            >
              Incidents page
            </Link>

            . All remediation actions remain manual.
              </>
            )}
          </p>

        </div>

      </div>

      {/* DATA CONNECTION STATUS */}

      {loading ? (

        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-400"
        >

          <RefreshCw
            size={18}
            className="animate-spin"
          />

          Retrieving saved investigations...

        </div>

      ) : error ? (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
        >

          <AlertTriangle
            size={20}
            className="shrink-0 text-red-400"
          />

          <div>

            <p className="text-sm font-semibold text-red-400">
              Investigation data unavailable
            </p>

            <p className="mt-1 text-sm text-slate-300">
              {error}
            </p>

            {lastUpdated && (
              <p className="mt-2 text-xs text-amber-400">
                Displaying previously loaded data.
              </p>
            )}

          </div>

        </div>

      ) : (

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

          <p className="flex items-center gap-2 text-sm text-emerald-400">

            <ShieldCheck size={17} />

            Saved investigation data loaded successfully.

          </p>

          {lastUpdated && (

            <p className="flex items-center gap-2 text-xs text-slate-400">

              <Clock size={14} />

              Last updated: {lastUpdated.toLocaleTimeString()}

            </p>

          )}

        </div>

      )}

      {/* INVESTIGATION STATISTICS */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-white">
          Investigation Overview
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <StatisticsCard
            title="Total AI Analyses"
            value={statistics?.total_analyses}
            icon={FileText}
            color="text-purple-400"
            description="All saved AI investigation reports"
          />

          <StatisticsCard
            title="Analyzed Incidents"
            value={statistics?.analyzed_incidents}
            icon={Target}
            color="text-blue-400"
            description="Unique incidents investigated using AI"
          />

        </div>

      </section>

      {/* PRIORITY DISTRIBUTION */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-white">
          Priority Distribution
        </h2>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

          {priorityCards.map((card) => (

            <div
              key={card.key}
              className="rounded-xl border border-slate-800 bg-slate-900 p-5"
            >

              <p className="text-sm text-slate-400">
                {card.label}
              </p>

              <p className={`mt-3 text-3xl font-bold ${card.color}`}>
                {statistics?.[card.key] ?? '--'}
              </p>

            </div>

          ))}

        </div>

      </section>

      {/* SEARCH AND FILTERS */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <h2 className="mb-4 flex items-center gap-2 font-semibold text-white">

          <Filter
            size={18}
            className="text-blue-400"
          />

          Investigation Filters

        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <div className="md:col-span-2">

            <label
              htmlFor="analysis-search"
              className="mb-2 block text-xs text-slate-400"
            >
              Search investigations
            </label>

            <div className="relative">

              <Search
                size={18}
                className="absolute left-3 top-3.5 text-slate-500"
              />

              <input
                id="analysis-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search ID, model, incident or summary..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
              />

            </div>

          </div>

          <div>

            <label
              htmlFor="analysis-priority"
              className="mb-2 block text-xs text-slate-400"
            >
              Priority
            </label>

            <select
              id="analysis-priority"
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value)
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >

              {PRIORITIES.map((option) => (

                <option
                  key={option}
                  value={option}
                >
                  {option === 'ALL'
                    ? 'All Priorities'
                    : option}
                </option>

              ))}

            </select>

          </div>

        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

          <p className="text-xs text-slate-400">

            Showing {filteredAnalyses.length} of{' '}
            {analyses.length} loaded investigations

          </p>

          {hasActiveFilters && (

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-blue-400 hover:bg-slate-800"
            >
              Reset Filters
            </button>

          )}

        </div>

        {statistics?.total_analyses > analyses.length && (

          <p className="mt-3 flex items-start gap-2 text-xs text-amber-400">

            <Info size={15} className="shrink-0" />

            Search and filters apply to the latest 100
            investigations. Statistics cover the entire database.

          </p>

        )}

      </section>

      {/* INVESTIGATION HISTORY */}

      {!loading &&
      hasActiveFilters &&
      filteredAnalyses.length === 0 ? (

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">

          <Search
            size={40}
            className="mx-auto text-slate-600"
          />

          <h2 className="mt-4 font-semibold text-white">
            No matching investigations
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Try a different search term or priority.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500"
          >
            Clear Filters
          </button>

        </section>

      ) : (

        <AnalysisHistory
          analyses={filteredAnalyses}
          loading={loading}
          error={error}
          selectedAnalysisId={selectedAnalysisId}
          onSelectAnalysis={selectAnalysis}
          onRefresh={refresh}
        />

      )}

      {/* SELECTED INVESTIGATION */}

      {visibleSelectedReport && (

        <section className="space-y-4">

          <div>

            <h2 className="text-lg font-semibold text-white">
              Selected Investigation
            </h2>

            <p className="mt-2 break-all font-mono text-xs text-slate-400">

              Incident ID: {visibleSelectedReport.incident_id}

            </p>

          </div>

          <AIAnalysisReport
            report={visibleSelectedReport}
          />

        </section>

      )}

    </div>
  )
}

export default AIAnalysis
