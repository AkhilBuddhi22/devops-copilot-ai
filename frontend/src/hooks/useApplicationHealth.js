import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  getApplicationHealth,
} from '../services/api'

// ==========================================
// MONITORING CONFIGURATION
// ==========================================

const REFRESH_INTERVAL = 5000

const HISTORY_LIMIT = 60

const VALID_STATUSES = [
  'HEALTHY',
  'WARNING',
  'DOWN',
]

// ==========================================
// RESPONSE VALIDATION
// ==========================================

function isValidHealthResponse(response) {
  return (
    response !== null &&
    typeof response === 'object' &&
    VALID_STATUSES.includes(response.status) &&
    typeof response.application === 'string' &&
    typeof response.url === 'string' &&
    typeof response.timestamp === 'string' &&
    !Number.isNaN(
      Date.parse(response.timestamp)
    ) &&
    (
      response.status_code === null ||
      Number.isInteger(response.status_code)
    ) &&
    (
      response.response_time_ms === null ||
      (
        Number.isFinite(response.response_time_ms) &&
        response.response_time_ms >= 0
      )
    )
  )
}

// ==========================================
// SESSION STATISTICS
// ==========================================

const initialStatistics = {
  totalChecks: 0,
  healthyChecks: 0,
  warningChecks: 0,
  failedChecks: 0,
  monitoringErrors: 0,
  latencySamples: 0,
  totalResponseTime: 0,
  minimumResponseTime: null,
  maximumResponseTime: null,
}

// ==========================================
// APPLICATION HEALTH HOOK
// ==========================================

function useApplicationHealth() {

  const [application, setApplication] =
    useState(null)

  const [history, setHistory] =
    useState([])

  const [statistics, setStatistics] =
    useState(initialStatistics)

  const [loading, setLoading] =
    useState(true)

  const [refreshing, setRefreshing] =
    useState(false)

  const [error, setError] =
    useState(null)

  const [lastUpdated, setLastUpdated] =
    useState(null)

  const sessionRef = useRef(null)

  // ========================================
  // RETRIEVE APPLICATION HEALTH
  // ========================================

  const fetchHealth = useCallback(
    async function runHealthCheck(session) {

      if (
        sessionRef.current !== session ||
        session.fetching
      ) {
        return false
      }

      clearTimeout(session.timer)

      session.fetching = true

      setRefreshing(true)

      try {

        const response =
          await getApplicationHealth()

        if (
          sessionRef.current !== session
        ) {
          return false
        }

        if (
          !isValidHealthResponse(response)
        ) {
          throw new Error(
            'Invalid application health response'
          )
        }

        const check = {
          ...response,
          check_id: ++session.checkId,
        }

        setApplication(response)

        setError(null)

        setLastUpdated(new Date())

        // Retain the latest 60 observations.

        setHistory((previous) => [
          ...previous,
          check,
        ].slice(-HISTORY_LIMIT))

        // Maintain statistics for the entire
        // current monitoring session.

        setStatistics((previous) => {

          const next = {
            ...previous,

            totalChecks:
              previous.totalChecks + 1,

            healthyChecks:
              previous.healthyChecks +
              Number(
                response.status === 'HEALTHY'
              ),

            warningChecks:
              previous.warningChecks +
              Number(
                response.status === 'WARNING'
              ),

            failedChecks:
              previous.failedChecks +
              Number(
                response.status === 'DOWN'
              ),
          }

          const latency =
            response.response_time_ms

          // Calculate latency statistics only
          // for available application responses.

          if (
            response.status !== 'DOWN' &&
            typeof latency === 'number'
          ) {

            next.latencySamples += 1

            next.totalResponseTime += latency

            next.minimumResponseTime =
              previous.minimumResponseTime === null
                ? latency
                : Math.min(
                    previous.minimumResponseTime,
                    latency
                  )

            next.maximumResponseTime =
              previous.maximumResponseTime === null
                ? latency
                : Math.max(
                    previous.maximumResponseTime,
                    latency
                  )
          }

          return next

        })

        return true

      } catch (requestError) {

        if (
          sessionRef.current !== session
        ) {
          return false
        }

        const detail =
          requestError.response?.data?.detail

        setError(
          typeof detail === 'string'
            ? detail
            : requestError.message ||
              'Unable to retrieve application health'
        )

        // Monitoring API failures are not
        // confirmed application outages.

        setStatistics((previous) => ({
          ...previous,

          monitoringErrors:
            previous.monitoringErrors + 1,
        }))

        return false

      } finally {

        session.fetching = false

        if (
          sessionRef.current === session
        ) {

          setLoading(false)

          setRefreshing(false)

          session.timer = setTimeout(
            () => {
              runHealthCheck(session)
            },
            REFRESH_INTERVAL
          )

        }

      }

    },
    []
  )

  // ========================================
  // AUTOMATIC MONITORING LIFECYCLE
  // ========================================

  useEffect(() => {

    const session = {
      fetching: false,
      timer: null,
      checkId: 0,
    }

    sessionRef.current = session

    session.timer = setTimeout(() => {
      fetchHealth(session)
    }, 0)

    return () => {

      clearTimeout(session.timer)

      if (
        sessionRef.current === session
      ) {
        sessionRef.current = null
      }

    }

  }, [fetchHealth])

  // ========================================
  // MANUAL REFRESH
  // ========================================

  const refresh = useCallback(() => {

    const session = sessionRef.current

    if (!session) {
      return Promise.resolve(false)
    }

    return fetchHealth(session)

  }, [fetchHealth])

  // ========================================
  // DERIVED STATISTICS
  // ========================================

  const availableChecks =
    statistics.healthyChecks +
    statistics.warningChecks

  const availability =
    statistics.totalChecks > 0
      ? (
          availableChecks /
          statistics.totalChecks
        ) * 100
      : null

  const averageResponseTime =
    statistics.latencySamples > 0
      ? (
          statistics.totalResponseTime /
          statistics.latencySamples
        )
      : null

  const currentStatus =
    error
      ? 'UNKNOWN'
      : application?.status || 'UNKNOWN'

  // ========================================
  // EXPOSE MONITORING DATA
  // ========================================

  return {
    application,
    history,

    statistics: {
      ...statistics,
      availableChecks,
      availability,
      averageResponseTime,
    },

    currentStatus,
    loading,
    refreshing,
    error,
    lastUpdated,
    refresh,

    refreshInterval: REFRESH_INTERVAL,
    historyLimit: HISTORY_LIMIT,
  }

}

export default useApplicationHealth