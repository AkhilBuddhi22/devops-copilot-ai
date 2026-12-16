import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  getAllAnalyses,
  getAnalysisStatistics,
} from '../services/api'

// ==========================================
// CONFIGURATION
// ==========================================

const ANALYSIS_LIMIT = 100

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  return (
    error?.message ||
    'Unable to retrieve saved AI investigations'
  )
}

// ==========================================
// AI ANALYSIS CENTER HOOK
// ==========================================

function useAnalysisCenter() {
  const [analyses, setAnalyses] = useState([])
  const [statistics, setStatistics] = useState(null)

  const [selectedAnalysisId, setSelectedAnalysisId] =
    useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const sessionRef = useRef(null)

  // ==========================================
  // FETCH SAVED INVESTIGATIONS AND STATISTICS
  // ==========================================

  const fetchAnalyses = useCallback(async (session) => {
    if (!session || session !== sessionRef.current) {
      return false
    }

    const requestId = ++session.requestId

    setLoading(true)
    setError(null)

    try {
      const [historyResponse, statsResponse] =
        await Promise.all([
          getAllAnalyses(ANALYSIS_LIMIT),
          getAnalysisStatistics(),
        ])

      if (!Array.isArray(historyResponse?.analyses)) {
        throw new Error('Invalid analysis history response')
      }

      if (
        !statsResponse ||
        typeof statsResponse.total_analyses !== 'number'
      ) {
        throw new Error('Invalid analysis statistics response')
      }

      // Ignore outdated responses.

      if (
        session !== sessionRef.current ||
        requestId !== session.requestId
      ) {
        return false
      }

      const reports = historyResponse.analyses

      setAnalyses(reports)
      setStatistics(statsResponse)

      // Preserve the selected report after refreshing.

      setSelectedAnalysisId((previousId) => {
        const existingReport = reports.some(
          (report) => report.analysis_id === previousId
        )

        if (existingReport) {
          return previousId
        }

        return reports[0]?.analysis_id ?? null
      })

      setLastUpdated(new Date())

      return true

    } catch (err) {
      if (
        session === sessionRef.current &&
        requestId === session.requestId
      ) {
        setError(getErrorMessage(err))
      }

      return false

    } finally {
      if (
        session === sessionRef.current &&
        requestId === session.requestId
      ) {
        setLoading(false)
      }
    }
  }, [])

  // ==========================================
  // INITIAL DATA LOADING
  // ==========================================

  useEffect(() => {
    const session = {
      requestId: 0,
    }

    sessionRef.current = session

    const timer = setTimeout(() => {
      if (sessionRef.current === session) {
        void fetchAnalyses(session)
      }
    }, 0)

    return () => {
      clearTimeout(timer)

      if (sessionRef.current === session) {
        sessionRef.current = null
      }
    }
  }, [fetchAnalyses])

  // ==========================================
  // MANUAL REFRESH
  // ==========================================

  const refresh = useCallback(async () => {
    return fetchAnalyses(sessionRef.current)
  }, [fetchAnalyses])

  // ==========================================
  // SELECT SAVED INVESTIGATION
  // ==========================================

  const selectAnalysis = useCallback((report) => {
    if (report?.analysis_id) {
      setSelectedAnalysisId(report.analysis_id)
    }
  }, [])

  // ==========================================
  // RETRIEVE SELECTED REPORT
  // ==========================================

  const selectedReport =
    analyses.find(
      (report) =>
        report.analysis_id === selectedAnalysisId
    ) || null

  // ==========================================
  // EXPOSE HOOK STATE
  // ==========================================

  return {
    analyses,
    statistics,
    selectedReport,
    selectedAnalysisId: selectedReport?.analysis_id ?? null,
    loading,
    error,
    lastUpdated,
    refresh,
    selectAnalysis,
  }
}

export default useAnalysisCenter