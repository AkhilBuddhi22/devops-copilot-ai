import { PUBLIC_DEMO_MODE } from '../config/demo'
import { Server, Container, Monitor, Info } from 'lucide-react'

function MonitoringScope({ environment }) {
  if (!environment) {
    return null
  }

  const isDocker = environment.app_env === 'docker'
  const EnvironmentIcon = isDocker ? Container : Monitor

  const environmentName = isDocker
    ? 'Docker'
    : environment.app_env === 'development'
      ? 'Development'
      : environment.app_env || 'Unknown'

  const scopeName =
    environment.monitoring_scope === 'linux-container-environment'
      ? 'Linux Container Environment'
      : environment.monitoring_scope === 'local-host'
        ? 'Local Host'
        : environment.monitoring_scope || 'Unknown'

  return (
    <section className="rounded-2xl border border-blue-500/20 bg-slate-900/70 p-5">

      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-500/10 p-3">
          <Server className="h-5 w-5 text-blue-400" />
        </div>

        <div>
          <h2 className="font-semibold text-white">
            Monitoring Environment
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Active deployment and resource monitoring scope
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <p className="text-xs text-slate-400">
            Deployment Environment
          </p>
          <div className="mt-2 flex items-center gap-2">
            <EnvironmentIcon className="h-5 w-5 text-blue-400" />
            <span className="font-semibold text-white">
              {environmentName}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <p className="text-xs text-slate-400">
            Operating System
          </p>
          <p className="mt-2 font-semibold text-white">
            {environment.operating_system || 'Unknown'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <p className="text-xs text-slate-400">
            Monitoring Scope
          </p>
          <p className="mt-2 font-semibold text-white">
            {scopeName}
          </p>
        </div>

      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg bg-blue-500/5 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          {PUBLIC_DEMO_MODE
            ? 'Resource metrics are simulated for demonstration purposes and do not represent real infrastructure.'
            : isDocker
            ? 'Resource metrics reflect the Linux environment visible to the backend container. They may differ from Windows host utilization and container-specific resource limits.'
            : 'Resource metrics reflect the operating system environment visible to the backend monitoring process.'}
        </p>
      </div>

    </section>
  )
}

export default MonitoringScope
