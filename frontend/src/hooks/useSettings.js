import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  getSettings,
  getDatabaseStatistics,
  getAnalysisStatistics,
} from '../services/api'


// ==========================================
// RESPONSE VALIDATION
// ==========================================

function isObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  )
}


function isValidSettings(response) {
  if (!isObject(response)) {
    return false
  }

  const requiredSections = [
    'application',
    'monitoring',
    'application_health',
    'ai',
    'logging',
    'storage',
    'security',
  ]

  return (
    typeof response.timestamp === 'string' &&
    Number.isFinite(Date.parse(response.timestamp)) &&
    requiredSections.every(
      (section) => isObject(response[section])
    ) &&
    isObject(response.monitoring.thresholds) &&
    ['cpu', 'memory', 'disk'].every(
      (resource) => {
        const threshold =
          response.monitoring.thresholds[resource]

        return (
          isObject(threshold) &&
          Number.isFinite(threshold.warning) &&
          Number.isFinite(threshold.critical)
        )
      }
    )
  )
}


function isValidCount(value) {
  return Number.isInteger(value) && value >= 0
}


function isValidDatabaseStatistics(response) {
  return (
    isObject(response) &&
    typeof response.database === 'string' &&
    isValidCount(response.total_incidents) &&
    isValidCount(response.total_metrics_records)
  )
}


function isValidAnalysisStatistics(response) {
  return (
    isObject(response) &&
    isValidCount(response.total_analyses) &&
    isValidCount(response.analyzed_incidents)
  )
}


function getErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  return (
    error?.message ||
    'Unable to retrieve application settings'
  )
}


// ==========================================
// SETTINGS HOOK
// ==========================================

export default function useSettings() {

  const [settings, setSettings] = useState(null)

  const [databaseStatistics, setDatabaseStatistics] =
    useState(null)

  const [analysisStatistics, setAnalysisStatistics] =
    useState(null)

  const [loading, setLoading] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] = useState(null)

  const [statisticsError, setStatisticsError] =
    useState(null)

  const [lastUpdated, setLastUpdated] = useState(null)

  const [statisticsLastUpdated, setStatisticsLastUpdated] =
    useState(null)

  const sessionRef = useRef(null)


  // ========================================
  // RETRIEVE CONFIGURATION AND STATISTICS
  // ========================================

  const fetchSettings = useCallback(async (session) => {

    if (
      sessionRef.current !== session ||
      session.fetching
    ) {
      return false
    }

    session.fetching = true

    setRefreshing(true)

    try {

      const [
        settingsResult,
        databaseResult,
        analysisResult,
      ] = await Promise.allSettled([
        getSettings(),
        getDatabaseStatistics(),
        getAnalysisStatistics(),
      ])

      if (sessionRef.current !== session) {
        return false
      }


      // ====================================
      // APPLICATION CONFIGURATION
      // ====================================

      let settingsSuccessful = false

      if (settingsResult.status === 'fulfilled') {

        if (isValidSettings(settingsResult.value)) {

          setSettings(settingsResult.value)

          setError(null)

          setLastUpdated(new Date())

          settingsSuccessful = true

        } else {

          setError('Invalid settings response')

        }

      } else {

        setError(
          getErrorMessage(settingsResult.reason)
        )

      }


      // ====================================
      // DATABASE STATISTICS
      // ====================================

      const statisticsErrors = []

      if (
        databaseResult.status === 'fulfilled' &&
        isValidDatabaseStatistics(databaseResult.value)
      ) {

        setDatabaseStatistics(databaseResult.value)

      } else {

        statisticsErrors.push(
          'Database statistics unavailable'
        )

      }


      // ====================================
      // AI INVESTIGATION STATISTICS
      // ====================================

      if (
        analysisResult.status === 'fulfilled' &&
        isValidAnalysisStatistics(analysisResult.value)
      ) {

        setAnalysisStatistics(analysisResult.value)

      } else {

        statisticsErrors.push(
          'AI investigation statistics unavailable'
        )

      }


      // ====================================
      // STATISTICS STATUS
      // ====================================

      setStatisticsError(
        statisticsErrors.length > 0
          ? statisticsErrors.join('. ')
          : null
      )

      if (statisticsErrors.length === 0) {

        setStatisticsLastUpdated(new Date())

      }

      return (
        settingsSuccessful &&
        statisticsErrors.length === 0
      )

    } catch (requestError) {

      if (sessionRef.current !== session) {
        return false
      }

      setError(getErrorMessage(requestError))

      setStatisticsError(
        'Unable to retrieve statistics'
      )

      return false

    } finally {

      session.fetching = false

      if (sessionRef.current === session) {

        setLoading(false)

        setRefreshing(false)

      }

    }

  }, [])


  // ========================================
  // INITIAL DATA RETRIEVAL
  // ========================================

  useEffect(() => {

    const session = {
      fetching: false,
    }

    sessionRef.current = session

    const timer = setTimeout(() => {

      void fetchSettings(session)

    }, 0)

    return () => {

      clearTimeout(timer)

      if (sessionRef.current === session) {

        sessionRef.current = null

      }

    }

  }, [fetchSettings])


  // ========================================
  // MANUAL REFRESH
  // ========================================

  const refresh = useCallback(() => {

    const session = sessionRef.current

    if (!session) {

      return Promise.resolve(false)

    }

    return fetchSettings(session)

  }, [fetchSettings])


  // ========================================
  // CONFIGURATION STATUS
  // ========================================

  const configurationStatus = error
    ? 'UNAVAILABLE'
    : settings
      ? 'AVAILABLE'
      : 'PENDING'


  // ========================================
  // PUBLIC HOOK INTERFACE
  // ========================================

  return {
    settings,
    databaseStatistics,
    analysisStatistics,
    loading,
    refreshing,
    error,
    statisticsError,
    lastUpdated,
    statisticsLastUpdated,
    configurationStatus,
    refresh,
  }

}