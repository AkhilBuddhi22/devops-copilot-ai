import { useCallback, useEffect, useRef, useState } from 'react'

import {
  getIncidents,
  getIncidentSummary,
  detectIncidents,
} from '../services/api'

const REFRESH_INTERVAL = 10000

function useIncidents() {
  const [incidents, setIncidents] = useState([])
  const [summary, setSummary] = useState(null)

  const [loading, setLoading] = useState(true)
  const [detecting, setDetecting] = useState(false)

  const [error, setError] = useState(null)
  const [detectionError, setDetectionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  const [lastUpdated, setLastUpdated] = useState(null)

  const mountedRef = useRef(false)
  const fetchingRef = useRef(false)
  const detectingRef = useRef(false)

  // Retrieve incident records and summary statistics

  const fetchIncidents = useCallback(async () => {
    if (!mountedRef.current || fetchingRef.current) {
      return false
    }

    fetchingRef.current = true

    try {
      const [incidentResponse, summaryResponse] =
        await Promise.all([
          getIncidents(),
          getIncidentSummary(),
        ])

      if (!Array.isArray(incidentResponse.incidents)) {
        throw new Error('Invalid incident response received')
      }

      if (!mountedRef.current) {
        return false
      }

      setIncidents(incidentResponse.incidents)
      setSummary(summaryResponse)
      setLastUpdated(new Date())
      setError(null)

      return true
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err.message || 'Unable to retrieve incident data'
        )
      }

      return false
    } finally {
      fetchingRef.current = false

      if (mountedRef.current) {
        setLoading(false)
      }
    }
  }, [])

  // Trigger manual incident detection

  const runDetection = useCallback(async () => {
    if (!mountedRef.current || detectingRef.current) {
      return
    }

    detectingRef.current = true

    setDetecting(true)
    setDetectionError(null)
    setSuccessMessage(null)

    try {
      await detectIncidents()

      if (!mountedRef.current) {
        return
      }

      setSuccessMessage(
        'Incident detection completed successfully.'
      )

      await fetchIncidents()
    } catch (err) {
      if (mountedRef.current) {
        setDetectionError(
          err.message || 'Incident detection failed'
        )
      }
    } finally {
      detectingRef.current = false

      if (mountedRef.current) {
        setDetecting(false)
      }
    }
  }, [fetchIncidents])

  // Automatically refresh incident data

  useEffect(() => {
    mountedRef.current = true

    let active = true
    let timer

    async function refreshLoop() {
      await fetchIncidents()

      if (active) {
        timer = setTimeout(
          refreshLoop,
          REFRESH_INTERVAL
        )
      }
    }

    refreshLoop()

    return () => {
      active = false
      mountedRef.current = false
      clearTimeout(timer)
    }
  }, [fetchIncidents])

  // Clear feedback messages

  const clearMessages = useCallback(() => {
    setSuccessMessage(null)
    setDetectionError(null)
  }, [])

  return {
    incidents,
    summary,
    loading,
    detecting,
    error,
    detectionError,
    successMessage,
    lastUpdated,
    fetchIncidents,
    runDetection,
    clearMessages,
  }
}

export default useIncidents