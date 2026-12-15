import { Monitor } from 'lucide-react'

import HistoricalMetrics from '../components/HistoricalMetrics'


function Monitoring() {

  return (

    <div className="space-y-8">

      {/* Page Header */}

      <div>

        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-blue-400">

          <Monitor className="h-5 w-5" />

          Infrastructure Observability

        </div>


        <h1 className="text-3xl font-bold tracking-tight text-white">

          System Monitoring

        </h1>


        <p className="mt-2 text-sm text-slate-400">

          Track CPU, memory and disk performance using

          continuously collected historical system metrics.

        </p>

      </div>


      {/* Historical Monitoring Dashboard */}

      <HistoricalMetrics />

    </div>

  )

}


export default Monitoring