import { useEffect, useState } from 'react'

import {
  getMetrics,
  getIncidentSummary,
  getAnalysisStatistics,
  getApplicationHealth,
} from '../services/api'

function useDashboardData() {
  const [metrics, setMetrics] = useState(null)
  const [incidents, setIncidents] = useState(null)
  const [analyses, setAnalyses] = useState(null)
  const [application, setApplication] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    let active = true
    let timer

    async function fetchDashboardData() {
      try {
        const results = await Promise.allSettled([
          getMetrics(),
          getIncidentSummary(),
          getAnalysisStatistics(),
          getApplicationHealth(),
        ])

        if (!active) return

        const setters = [
          setMetrics,
          setIncidents,
          setAnalyses,
          setApplication,
        ]

        const failed = []

        const names = [
          'System metrics',
          'Incident statistics',
          'AI statistics',
          'Application health',
        ]

        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            setters[index](result.value)
          } else {
            setters[index](null)
            failed.push(names[index])
          }
        })

        setError(
          failed.length
            ? `Unavailable: ${failed.join(', ')}`
            : null
        )

        if (failed.length === 0) {
          setLastUpdated(new Date())
        }
      } catch {
        if (active) {
          setError('Unable to retrieve dashboard data')
        }
      } finally {
        if (active) {
          setLoading(false)

          timer = setTimeout(
            fetchDashboardData,
            5000
          )
        }
      }
    }

    fetchDashboardData()

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [])

  return {
    metrics,
    incidents,
    analyses,
    application,
    loading,
    error,
    lastUpdated,
  }
}

export default useDashboardData