import {
  Settings as SettingsIcon,
  RefreshCw,
  Server,
  Activity,
  BrainCircuit,
  Database,
  FileText,
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Info,
  Cpu,
  HardDrive,
  MemoryStick,
  Lock,
} from 'lucide-react'

import useSettings from '../hooks/useSettings'


// ==========================================
// REUSABLE UI COMPONENTS
// ==========================================

function SectionCard({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

      <div className="mb-6 flex items-start gap-3">

        <div className="rounded-xl bg-blue-500/10 p-3">
          <Icon className="h-5 w-5 text-blue-400" />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white">
            {title}
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {description}
          </p>
        </div>

      </div>

      {children}

    </section>
  )
}


function SettingRow({ label, value }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 py-4 last:border-b-0">

      <span className="text-sm text-slate-400">
        {label}
      </span>

      <span className="max-w-full break-all text-right text-sm font-medium text-slate-100">
        {value ?? '--'}
      </span>

    </div>
  )
}


function StatusBadge({
  children,
  variant = 'neutral',
}) {

  const styles = {
    success:
      'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',

    warning:
      'border-amber-500/20 bg-amber-500/10 text-amber-400',

    danger:
      'border-red-500/20 bg-red-500/10 text-red-400',

    info:
      'border-blue-500/20 bg-blue-500/10 text-blue-400',

    neutral:
      'border-slate-700 bg-slate-800 text-slate-300',
  }

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${styles[variant]}`}
    >
      {children}
    </span>
  )
}


function BooleanBadge({
  value,
  trueLabel = 'Enabled',
  falseLabel = 'Disabled',
  trueVariant = 'success',
  falseVariant = 'neutral',
}) {

  if (typeof value !== 'boolean') {
    return <StatusBadge>Unknown</StatusBadge>
  }

  return (
    <StatusBadge
      variant={value ? trueVariant : falseVariant}
    >
      {value ? trueLabel : falseLabel}
    </StatusBadge>
  )
}


function StatisticCard({
  title,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5">

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm text-slate-400">
          {title}
        </p>

        <Icon className="h-5 w-5 text-blue-400" />

      </div>

      <p className="mt-4 text-3xl font-bold text-white">

        {Number.isFinite(value)
          ? value.toLocaleString()
          : '--'}

      </p>

    </div>
  )
}


function formatTimestamp(value) {

  if (!value) {
    return '--'
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleString()
}


function formatMeasurement(value, unit) {

  return Number.isFinite(value)
    ? `${value} ${unit}`
    : '--'
}


// ==========================================
// MONITORING THRESHOLD CARD
// ==========================================

function ThresholdCard({
  title,
  icon: Icon,
  threshold,
}) {

  const warning = threshold?.warning

  const critical = threshold?.critical

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5">

      <div className="mb-5 flex items-center gap-3">

        <Icon className="h-5 w-5 text-blue-400" />

        <h3 className="font-semibold text-white">
          {title}
        </h3>

      </div>

      <div className="space-y-5">

        <div>

          <div className="mb-2 flex justify-between text-sm">

            <span className="text-slate-400">
              Warning
            </span>

            <span className="font-semibold text-amber-400">
              {formatMeasurement(warning, '%')}
            </span>

          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-800">

            <div
              className="h-full rounded-full bg-amber-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, warning ?? 0)
                )}%`,
              }}
            />

          </div>

        </div>

        <div>

          <div className="mb-2 flex justify-between text-sm">

            <span className="text-slate-400">
              Critical
            </span>

            <span className="font-semibold text-red-400">
              {formatMeasurement(critical, '%')}
            </span>

          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-800">

            <div
              className="h-full rounded-full bg-red-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, critical ?? 0)
                )}%`,
              }}
            />

          </div>

        </div>

      </div>

    </div>
  )
}


// ==========================================
// SETTINGS PAGE
// ==========================================

export default function Settings() {

  const {
    settings,
    databaseStatistics,
    analysisStatistics,
    loading,
    refreshing,
    error,
    statisticsError,
    lastUpdated,
    statisticsLastUpdated,
    configurationStatus,
    refresh,
  } = useSettings()

  const application = settings?.application

  const monitoring = settings?.monitoring

  const applicationHealth =
    settings?.application_health

  const ai = settings?.ai

  const logging = settings?.logging

  const storage = settings?.storage

  const security = settings?.security


  return (
    <div className="space-y-8">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <p className="mb-2 text-sm font-medium text-blue-400">
            System Administration
          </p>

          <h1 className="text-3xl font-bold text-white">
            Settings
          </h1>

          <p className="mt-2 text-slate-400">
            View application configuration, monitoring
            thresholds and system information.
          </p>

        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            className={`h-4 w-4 ${
              refreshing ? 'animate-spin' : ''
            }`}
          />

          {refreshing
            ? 'Refreshing...'
            : 'Refresh Settings'}

        </button>

      </div>


      {/* READ-ONLY NOTICE */}

      <div className="flex items-start gap-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">

        <Lock className="mt-1 h-5 w-5 shrink-0 text-blue-400" />

        <div>

          <h2 className="font-semibold text-blue-300">
            Read-Only Configuration
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Configuration values are retrieved directly
            from the backend. This dashboard does not
            modify settings, expose API credentials or
            execute remediation commands.
          </p>

        </div>

      </div>


      {/* LOADING STATUS */}

      {loading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-300"
        >

          <RefreshCw className="h-5 w-5 animate-spin text-blue-400" />

          Retrieving application settings...

        </div>
      )}


      {/* CONFIGURATION ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 p-5"
        >

          <div className="flex items-center gap-3 text-red-400">

            <AlertTriangle className="h-5 w-5" />

            <h2 className="font-semibold">
              Configuration unavailable
            </h2>

          </div>

          <p className="mt-2 text-sm text-red-300">
            {error}
          </p>

          {settings && (
            <p className="mt-2 text-sm text-slate-400">
              Displaying previously retrieved settings.
              Current information may be outdated.
            </p>
          )}

        </div>
      )}


      {/* CONFIGURATION AVAILABLE */}

      {configurationStatus === 'AVAILABLE' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

          <div className="flex items-center gap-2 text-emerald-400">

            <CheckCircle2 className="h-5 w-5" />

            <span className="text-sm font-medium">
              Configuration retrieved successfully
            </span>

          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">

            <Clock className="h-4 w-4" />

            Last updated: {formatTimestamp(lastUpdated)}

          </div>

        </div>
      )}


      {/* CONFIGURATION SUMMARY */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

          <SettingsIcon className="mb-4 h-6 w-6 text-blue-400" />

          <p className="text-sm text-slate-400">
            Application Version
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {application?.version
              ? `v${application.version}`
              : '--'}
          </p>

        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

          <Server className="mb-4 h-6 w-6 text-cyan-400" />

          <p className="text-sm text-slate-400">
            Environment
          </p>

          <p className="mt-2 break-words text-xl font-bold capitalize text-white">
            {application?.environment ?? '--'}
          </p>

        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

          <BrainCircuit className="mb-4 h-6 w-6 text-purple-400" />

          <p className="text-sm text-slate-400">
            AI Configuration
          </p>

          <div className="mt-3">

            <BooleanBadge
              value={ai?.configured}
              trueLabel="Configured"
              falseLabel="Not Configured"
              falseVariant="warning"
            />

          </div>

        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

          <ShieldCheck className="mb-4 h-6 w-6 text-emerald-400" />

          <p className="text-sm text-slate-400">
            Settings Access
          </p>

          <div className="mt-3">

            <BooleanBadge
              value={security?.settings_read_only}
              trueLabel="Read Only"
              falseLabel="Not Read Only"
              falseVariant="warning"
            />

          </div>

        </div>

      </div>


      {/* APPLICATION AND INFRASTRUCTURE */}

      <div className="grid gap-6 xl:grid-cols-2">

        <SectionCard
          title="Application Information"
          description="Application runtime and environment details."
          icon={Server}
        >

          <SettingRow
            label="Application Name"
            value={application?.name}
          />

          <SettingRow
            label="Version"
            value={application?.version}
          />

          <SettingRow
            label="Environment"
            value={application?.environment}
          />

          <SettingRow
            label="Operating System"
            value={application?.operating_system}
          />

          <SettingRow
            label="Python Version"
            value={application?.python_version}
          />

        </SectionCard>


        <SectionCard
          title="Infrastructure Configuration"
          description="System monitoring and collection settings."
          icon={Activity}
        >

          <SettingRow
            label="Monitoring Scope"
            value={monitoring?.scope}
          />

          <SettingRow
            label="Metrics Collection Interval"
            value={formatMeasurement(
              monitoring?.metrics_collection_interval_seconds,
              'seconds'
            )}
          />

          <SettingRow
            label="Configuration Timestamp"
            value={formatTimestamp(settings?.timestamp)}
          />

          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <p className="text-xs leading-relaxed text-slate-400">
              Metrics collection waits for the configured
              interval after each collection completes.
              Actual sampling frequency may vary.
            </p>

          </div>

        </SectionCard>

      </div>


      {/* MONITORING THRESHOLDS */}

      <SectionCard
        title="Monitoring Thresholds"
        description="Backend warning and critical utilization limits."
        icon={Activity}
      >

        <div className="grid gap-4 lg:grid-cols-3">

          <ThresholdCard
            title="CPU Utilization"
            icon={Cpu}
            threshold={monitoring?.thresholds?.cpu}
          />

          <ThresholdCard
            title="Memory Utilization"
            icon={MemoryStick}
            threshold={monitoring?.thresholds?.memory}
          />

          <ThresholdCard
            title="Disk Utilization"
            icon={HardDrive}
            threshold={monitoring?.thresholds?.disk}
          />

        </div>

        <p className="mt-5 text-xs text-slate-400">
          These thresholds apply to backend monitoring
          and incident detection. Prometheus alert rules
          are configured separately.
        </p>

      </SectionCard>


      {/* APPLICATION HEALTH AND AI */}

      <div className="grid gap-6 xl:grid-cols-2">

        <SectionCard
          title="Application Health Configuration"
          description="Health check timeout and latency limits."
          icon={Activity}
        >

          <SettingRow
            label="Request Timeout"
            value={formatMeasurement(
              applicationHealth?.request_timeout_seconds,
              'seconds'
            )}
          />

          <SettingRow
            label="Warning Response Time"
            value={formatMeasurement(
              applicationHealth?.warning_response_time_ms,
              'ms'
            )}
          />

        </SectionCard>


        <SectionCard
          title="AI Configuration"
          description="AI provider and investigation settings."
          icon={BrainCircuit}
        >

          <SettingRow
            label="AI Provider"
            value={ai?.provider}
          />

          <SettingRow
            label="AI Model"
            value={ai?.model}
          />

          <SettingRow
            label="Configuration Status"
            value={
              <BooleanBadge
                value={ai?.configured}
                trueLabel="Configured"
                falseLabel="Not Configured"
                falseVariant="warning"
              />
            }
          />

          <SettingRow
            label="Connectivity Verification"
            value={
              <BooleanBadge
                value={ai?.connectivity_verified}
                trueLabel="Verified"
                falseLabel="Not Checked"
                falseVariant="info"
              />
            }
          />

          <SettingRow
            label="Automatic Remediation"
            value={
              <BooleanBadge
                value={ai?.automatic_remediation}
                trueVariant="warning"
              />
            }
          />

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-purple-500/5 p-4">

            <Info className="h-4 w-4 shrink-0 text-purple-400" />

            <p className="text-xs leading-relaxed text-slate-400">
              A configured AI provider does not guarantee
              connectivity. Viewing these settings does
              not make a Gemini API request.
            </p>

          </div>

        </SectionCard>

      </div>


      {/* LOGGING AND STORAGE */}

      <div className="grid gap-6 xl:grid-cols-2">

        <SectionCard
          title="Logging Configuration"
          description="Application logging and rotation policy."
          icon={FileText}
        >

          <SettingRow
            label="Log Level"
            value={logging?.level}
          />

          <SettingRow
            label="Log Rotation"
            value={
              <BooleanBadge
                value={logging?.rotation_enabled}
              />
            }
          />

          <SettingRow
            label="Maximum Log File Size"
            value={formatMeasurement(
              logging?.max_file_size_mb,
              'MiB'
            )}
          />

          <SettingRow
            label="Backup Files"
            value={logging?.backup_count}
          />

          <SettingRow
            label="File Encoding"
            value={logging?.encoding}
          />

        </SectionCard>


        <SectionCard
          title="Storage Configuration"
          description="Database engine and persistence settings."
          icon={Database}
        >

          <SettingRow
            label="Database Engine"
            value={storage?.database_engine}
          />

          <SettingRow
            label="Database File"
            value={databaseStatistics?.database}
          />

          <SettingRow
            label="Persistent Storage"
            value={
              <BooleanBadge
                value={storage?.persistent_storage}
              />
            }
          />

        </SectionCard>

      </div>


      {/* DATABASE STATISTICS */}

      <SectionCard
        title="Database Statistics"
        description="Stored monitoring records and AI investigations."
        icon={Database}
      >

        {statisticsError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300"
          >

            <p className="font-semibold">
              Statistics partially or fully unavailable
            </p>

            <p className="mt-1">
              {statisticsError}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Previously retrieved counts may be outdated.
            </p>

          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatisticCard
            title="Stored Metrics"
            value={databaseStatistics?.total_metrics_records}
            icon={Activity}
          />

          <StatisticCard
            title="Stored Incidents"
            value={databaseStatistics?.total_incidents}
            icon={AlertTriangle}
          />

          <StatisticCard
            title="AI Investigations"
            value={analysisStatistics?.total_analyses}
            icon={BrainCircuit}
          />

          <StatisticCard
            title="Analyzed Incidents"
            value={analysisStatistics?.analyzed_incidents}
            icon={CheckCircle2}
          />

        </div>

        <p className="mt-5 text-xs text-slate-400">
          Last complete statistics refresh:
          {' '}
          {formatTimestamp(statisticsLastUpdated)}
        </p>

      </SectionCard>


      {/* SECURITY CONFIGURATION */}

      <SectionCard
        title="Security Configuration"
        description="Configuration access and remediation safeguards."
        icon={ShieldCheck}
      >

        <SettingRow
          label="Read-Only Settings"
          value={
            <BooleanBadge
              value={security?.settings_read_only}
              falseVariant="warning"
            />
          }
        />

        <SettingRow
          label="Automatic Remediation"
          value={
            <BooleanBadge
              value={security?.automatic_remediation}
              trueVariant="warning"
            />
          }
        />

        <SettingRow
          label="Credentials Exposed"
          value={
            <BooleanBadge
              value={security?.credentials_exposed}
              trueLabel="Yes"
              falseLabel="No"
              trueVariant="danger"
              falseVariant="success"
            />
          }
        />

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">

          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />

          <div>

            <p className="text-sm font-medium text-white">
              Manual Remediation Only
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              AI investigations provide troubleshooting
              recommendations. Operators must independently
              review and execute any corrective actions.
              These configuration indicators are not a
              comprehensive security audit.
            </p>

          </div>

        </div>

      </SectionCard>


      {/* PAGE FOOTER */}

      <div className="border-t border-slate-800 py-5 text-center">

        <p className="text-xs text-slate-500">
          DevOps Copilot AI | Read-Only System Configuration
        </p>

      </div>

    </div>
  )
}