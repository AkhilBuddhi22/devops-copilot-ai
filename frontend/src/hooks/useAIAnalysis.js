import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  getIncidentAnalyses,
  generateIncidentAnalysis,
} from '../services/api'

const HISTORY_LIMIT = 20

// Extract readable API error messages

function getErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  return error?.message || fallback
}

// AI analysis management hook

function useAIAnalysis(incidentId) {
  const [history, setHistory] = useState([])
  const [selectedAnalysisId, setSelectedAnalysisId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  const [error, setError] = useState(null)
  const [generationError, setGenerationError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  const sessionRef = useRef(null)
  const generationLockRef = useRef(false)

  // Retrieve previously saved AI reports

  const fetchHistory = useCallback(
    async (session, selectLatest = false) => {
      if (!session || session !== sessionRef.current) {
        return false
      }

      const requestId = ++session.requestId

      setLoading(true)
      setError(null)

      try {
        const response = await getIncidentAnalyses(
          session.incidentId,
          HISTORY_LIMIT
        )

        if (!Array.isArray(response?.analyses)) {
          throw new Error('Invalid analysis history response')
        }

        // Ignore outdated API responses

        if (
          session !== sessionRef.current ||
          requestId !== session.requestId
        ) {
          return false
        }

        const reports = response.analyses.filter(
          (report) =>
            report.incident_id === session.incidentId
        )

        setHistory(reports)

        // Preserve the selected report when refreshing history

        setSelectedAnalysisId((previousId) => {
          if (
            !selectLatest &&
            reports.some(
              (report) => report.analysis_id === previousId
            )
          ) {
            return previousId
          }

          return reports[0]?.analysis_id ?? null
        })

        return true
      } catch (err) {
        if (
          session === sessionRef.current &&
          requestId === session.requestId
        ) {
          setError(
            getErrorMessage(
              err,
              'Unable to retrieve AI analysis history'
            )
          )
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
    },
    []
  )

  // Load saved reports when the selected incident changes

  useEffect(() => {
    if (!incidentId) {
      return
    }

    const session = {
      incidentId,
      requestId: 0,
    }

    sessionRef.current = session

    // Schedule the initial request asynchronously.
    // This avoids synchronous state updates inside useEffect.

    const timer = setTimeout(() => {
      if (sessionRef.current === session) {
        void fetchHistory(session, true)
      }
    }, 0)

    // Clean up pending requests when the component unmounts
    // or the selected incident changes.

    return () => {
      clearTimeout(timer)

      if (sessionRef.current === session) {
        sessionRef.current = null
      }
    }
  }, [incidentId, fetchHistory])

  // Manually refresh saved analysis history

  const refreshHistory = useCallback(async () => {
    const session = sessionRef.current

    if (!session || session.incidentId !== incidentId) {
      return false
    }

    return fetchHistory(session)
  }, [incidentId, fetchHistory])

  // Select a previously generated AI report

  const selectAnalysis = useCallback(
    (report) => {
      if (
        report?.incident_id === incidentId &&
        report?.analysis_id
      ) {
        setSelectedAnalysisId(report.analysis_id)
      }
    },
    [incidentId]
  )

  // Generate a new AI investigation

  const runAnalysis = useCallback(async () => {
    const session = sessionRef.current

    // Prevent invalid or duplicate generation requests

    if (
      !session ||
      session.incidentId !== incidentId ||
      generationLockRef.current
    ) {
      return
    }

    generationLockRef.current = true

    setGenerating(true)
    setGenerationError(null)
    setSuccessMessage(null)

    try {
      // Request a new AI analysis from the FastAPI backend

      await generateIncidentAnalysis(incidentId)

      // Ignore responses belonging to an outdated session

      if (session !== sessionRef.current) {
        return
      }

      // Retrieve the newly saved report from SQLite

      const refreshed = await fetchHistory(session, true)

      if (session !== sessionRef.current) {
        return
      }

      setSuccessMessage(
        refreshed
          ? 'AI analysis generated and saved successfully.'
          : 'AI analysis generated. Refresh history to retrieve the report.'
      )
    } catch (err) {
      if (session === sessionRef.current) {
        setGenerationError(
          getErrorMessage(
            err,
            'Unable to generate AI analysis'
          )
        )
      }
    } finally {
      generationLockRef.current = false

      if (sessionRef.current) {
        setGenerating(false)
      }
    }
  }, [incidentId, fetchHistory])

  // Clear success and error messages

  const clearMessages = useCallback(() => {
    setGenerationError(null)
    setSuccessMessage(null)
  }, [])

  // Ensure only reports belonging to the selected incident
  // are displayed in the dashboard.

  const visibleHistory = history.filter(
    (report) => report.incident_id === incidentId
  )

  // Retrieve the currently selected report

  const selectedReport =
    visibleHistory.find(
      (report) => report.analysis_id === selectedAnalysisId
    ) || null

  // Expose state and functions to the AI investigation panel

  return {
    history: visibleHistory,
    selectedReport,
    selectedAnalysisId: selectedReport?.analysis_id ?? null,
    loading: Boolean(incidentId) && loading,
    generating,
    error,
    generationError,
    successMessage,
    refreshHistory,
    selectAnalysis,
    runAnalysis,
    clearMessages,
  }
}

export default useAIAnalysis