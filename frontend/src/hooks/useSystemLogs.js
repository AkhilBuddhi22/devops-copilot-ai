import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  getLogs,
} from '../services/api'

// ==========================================
// MONITORING CONFIGURATION
// ==========================================

const REFRESH_INTERVAL = 5000
const LOG_LIMIT = 200

const VALID_LEVELS = [
  'DEBUG',
  'INFO',
  'WARNING',
  'ERROR',
  'CRITICAL',
]

// ==========================================
// RESPONSE VALIDATION
// ==========================================

function isValidLog(log) {
  return (
    log !== null &&
    typeof log === 'object' &&
    typeof log.timestamp === 'string' &&
    log.timestamp.trim().length > 0 &&
    typeof log.level === 'string' &&
    VALID_LEVELS.includes(log.level) &&
    typeof log.message === 'string'
  )
}

function isValidLogsResponse(response) {
  return (
    response !== null &&
    typeof response === 'object' &&
    Array.isArray(response.logs) &&
    Number.isInteger(response.total_logs) &&
    response.total_logs >= 0 &&
    response.total_logs === response.logs.length &&
    response.logs.every(isValidLog)
  )
}

// ==========================================
// LOG STATISTICS
// ==========================================

function calculateStatistics(logs) {
  const statistics = {
    totalLogs: logs.length,
    debugLogs: 0,
    infoLogs: 0,
    warningLogs: 0,
    errorLogs: 0,
    criticalLogs: 0,
    issueLogs: 0,
  }

  logs.forEach((log) => {
    switch (log.level) {
      case 'DEBUG':
        statistics.debugLogs += 1
        break

      case 'INFO':
        statistics.infoLogs += 1
        break

      case 'WARNING':
        statistics.warningLogs += 1
        break

      case 'ERROR':
        statistics.errorLogs += 1
        break

      case 'CRITICAL':
        statistics.criticalLogs += 1
        break

      default:
        break
    }
  })

  statistics.issueLogs =
    statistics.warningLogs +
    statistics.errorLogs +
    statistics.criticalLogs

  return statistics
}

// ==========================================
// SYSTEM LOGS HOOK
// ==========================================

export default function useSystemLogs() {
  const [logs, setLogs] = useState([])

  const [loading, setLoading] = useState(true)

  const [refreshing, setRefreshing] =
    useState(false)

  const [error, setError] = useState(null)

  const [lastUpdated, setLastUpdated] =
    useState(null)

  const sessionRef = useRef(null)

  // ========================================
  // FETCH SYSTEM LOGS
  // ========================================

  const fetchLogs = useCallback(
    async function runLogRequest(session) {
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
        const response = await getLogs(
          LOG_LIMIT
        )

        // Ignore responses from old sessions
        if (sessionRef.current !== session) {
          return false
        }

        // Validate backend response
        if (!isValidLogsResponse(response)) {
          throw new Error(
            'Invalid system logs response'
          )
        }

        // Backend returns logs oldest first.
        // Reverse the snapshot for newest-first display.
        const latestLogs = response.logs
          .slice(-LOG_LIMIT)
          .reverse()

        setLogs(latestLogs)

        setError(null)

        setLastUpdated(new Date())

        return true

      } catch (requestError) {
        if (sessionRef.current !== session) {
          return false
        }

        const backendDetail =
          requestError?.response?.data?.detail

        const errorMessage =
          typeof backendDetail === 'string'
            ? backendDetail
            : requestError?.message ||
              'Unable to retrieve system logs'

        setError(errorMessage)

        // Preserve previously retrieved logs
        // when the monitoring API is unavailable.

        return false

      } finally {
        session.fetching = false

        if (sessionRef.current === session) {
          setLoading(false)

          setRefreshing(false)

          // Schedule the next request only
          // after the current request completes.
          session.timer = setTimeout(
            () => {
              void runLogRequest(session)
            },
            REFRESH_INTERVAL
          )
        }
      }
    },
    []
  )

  // ========================================
  // AUTOMATIC POLLING LIFECYCLE
  // ========================================

  useEffect(() => {
    const session = {
      fetching: false,
      timer: null,
    }

    sessionRef.current = session

    session.timer = setTimeout(() => {
      void fetchLogs(session)
    }, 0)

    return () => {
      clearTimeout(session.timer)

      if (sessionRef.current === session) {
        sessionRef.current = null
      }
    }
  }, [fetchLogs])

  // ========================================
  // MANUAL REFRESH
  // ========================================

  const refresh = useCallback(() => {
    const session = sessionRef.current

    if (!session) {
      return Promise.resolve(false)
    }

    return fetchLogs(session)
  }, [fetchLogs])

  // ========================================
  // DERIVED STATISTICS
  // ========================================

  const statistics = calculateStatistics(logs)

  const monitoringStatus = error
    ? 'UNAVAILABLE'
    : lastUpdated
      ? 'ACTIVE'
      : 'PENDING'

  // ========================================
  // PUBLIC HOOK INTERFACE
  // ========================================

  return {
    logs,
    statistics,
    loading,
    refreshing,
    error,
    lastUpdated,
    monitoringStatus,
    refresh,
    refreshInterval: REFRESH_INTERVAL,
    logLimit: LOG_LIMIT,
  }
}