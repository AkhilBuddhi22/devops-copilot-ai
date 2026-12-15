import { useEffect, useState } from 'react'
import { getMetricsHistory } from '../services/api'


const REFRESH_INTERVAL = 5000
const HISTORY_LIMIT = 1000


function useMetricsHistory(rangeMinutes = 15) {

  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)


  useEffect(() => {

    let active = true
    let timer

    async function fetchHistory() {

      try {

        const response = await getMetricsHistory(
          HISTORY_LIMIT
        )

        if (!active) return

        const records = response.metrics_history

        if (!Array.isArray(records)) {
          throw new Error('Invalid historical metrics response')
        }

        const now = Date.now()

        const cutoff =
          now - rangeMinutes * 60 * 1000

        const formattedHistory = records

          .map((record) => ({

            id: record.id,

            timestamp: record.timestamp,

            time: new Date(
              record.timestamp
            ).getTime(),

            cpu: record.cpu_usage,

            memory: record.memory_usage,

            disk: record.disk_usage,

            cpuStatus: record.cpu_status,

            memoryStatus: record.memory_status,

            diskStatus: record.disk_status,

            overallStatus: record.overall_status

          }))

          .filter(
            (record) =>
              Number.isFinite(record.time) &&
              record.time >= cutoff &&
              record.time <= now
          )

          .sort(
            (a, b) => a.time - b.time || a.id - b.id
          )


        setHistory(formattedHistory)

        setError(null)

        setLastUpdated(new Date())

      } catch (err) {

        if (active) {

          setError(
            err.message ||
            'Unable to retrieve historical metrics'
          )

        }

      } finally {

        if (active) {

          setLoading(false)

          timer = setTimeout(
            fetchHistory,
            REFRESH_INTERVAL
          )

        }

      }

    }


    fetchHistory()


    return () => {

      active = false

      clearTimeout(timer)

    }

  }, [rangeMinutes])


  return {

    history,

    loading,

    error,

    lastUpdated

  }

}


export default useMetricsHistory