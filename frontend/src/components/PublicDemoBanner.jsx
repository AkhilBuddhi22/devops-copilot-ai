import { PUBLIC_DEMO_MODE } from '../config/demo'

function PublicDemoBanner() {
  if (!PUBLIC_DEMO_MODE) {
    return null
  }

  return (
    <section
      aria-label="Public demonstration"
      className="mb-6 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
          Public Demo
        </span>

        <span className="text-xs font-medium text-slate-400">
          Read-only portfolio demonstration
        </span>
      </div>

      <p className="mt-3 text-sm font-medium text-cyan-100">
        Explore DevOps Copilot AI
      </p>

      <p className="mt-1 text-sm leading-relaxed text-slate-400">
        Infrastructure metrics, incidents, logs and investigation
        reports are simulated. Live monitoring, incident detection
        and Gemini AI generation are disabled in this public demo.
      </p>
    </section>
  )
}

export default PublicDemoBanner
