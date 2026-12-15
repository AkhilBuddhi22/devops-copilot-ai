import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  renderHook,
  act,
  cleanup,
} from '@testing-library/react'

import useDashboardData from '../hooks/useDashboardData'

import {
  getMetrics,
  getIncidentSummary,
  getAnalysisStatistics,
  getApplicationHealth,
} from '../services/api'


// ==========================================
// MOCK API SERVICES
// ==========================================

vi.mock('../services/api', () => ({
  getMetrics: vi.fn(),
  getIncidentSummary: vi.fn(),
  getAnalysisStatistics: vi.fn(),
  getApplicationHealth: vi.fn(),
}))


// ==========================================
// MOCK DASHBOARD DATA
// ==========================================

const metricsData = {
  status: 'HEALTHY',
  metrics: {
    cpu: {
      usage_percent: 45,
      status: 'NORMAL',
    },
    memory: {
      usage_percent: 65,
      status: 'NORMAL',
    },
    disk: {
      usage_percent: 70,
      status: 'NORMAL',
    },
  },
}

const incidentData = {
  total_incidents: 10,
  open_incidents: 3,
  resolved_incidents: 7,
  critical_incidents: 1,
  warning_incidents: 2,
}

const analysisData = {
  total_analyses: 5,
}

const applicationData = {
  status: 'HEALTHY',
  status_code: 200,
  response_time_ms: 25,
}


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(
    new Date('2026-12-15T13:00:00Z')
  )

  getMetrics.mockReset()
  getIncidentSummary.mockReset()
  getAnalysisStatistics.mockReset()
  getApplicationHealth.mockReset()

  getMetrics.mockResolvedValue(metricsData)

  getIncidentSummary.mockResolvedValue(
    incidentData
  )

  getAnalysisStatistics.mockResolvedValue(
    analysisData
  )

  getApplicationHealth.mockResolvedValue(
    applicationData
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()
})


// ==========================================
// HELPER FUNCTIONS
// ==========================================

async function settleRequests() {
  await act(async () => {
    await Promise.resolve()
  })
}

async function advancePolling(milliseconds = 5000) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}


// ==========================================
// DASHBOARD HOOK TESTS
// ==========================================

describe('useDashboardData', () => {

  it('starts with an initial loading state', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    expect(result.current.loading).toBe(true)
    expect(result.current.metrics).toBeNull()
    expect(result.current.incidents).toBeNull()
    expect(result.current.analyses).toBeNull()
    expect(result.current.application).toBeNull()
    expect(result.current.error).toBeNull()
    expect(result.current.lastUpdated).toBeNull()

    await settleRequests()
  })

  it('calls all dashboard API services', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(getMetrics).toHaveBeenCalledTimes(1)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(1)

    expect(
      getAnalysisStatistics
    ).toHaveBeenCalledTimes(1)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)

    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('stores system metrics successfully', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.metrics).toEqual(
      metricsData
    )
  })

  it('stores incident statistics successfully', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.incidents).toEqual(
      incidentData
    )
  })

  it('stores AI analysis statistics successfully', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.analyses).toEqual(
      analysisData
    )
  })

  it('stores application health successfully', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.application).toEqual(
      applicationData
    )
  })

  it('updates the timestamp after successful requests', async () => {
    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.lastUpdated).toEqual(
      new Date('2026-12-15T13:00:00Z')
    )
  })

  it('handles a single API failure', async () => {
    getMetrics.mockRejectedValueOnce(
      new Error('Metrics unavailable')
    )

    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.metrics).toBeNull()

    expect(result.current.incidents).toEqual(
      incidentData
    )

    expect(result.current.analyses).toEqual(
      analysisData
    )

    expect(result.current.application).toEqual(
      applicationData
    )

    expect(result.current.error).toBe(
      'Unavailable: System metrics'
    )

    expect(result.current.loading).toBe(false)
    expect(result.current.lastUpdated).toBeNull()
  })

  it('handles multiple API failures', async () => {
    getIncidentSummary.mockRejectedValueOnce(
      new Error('Incidents unavailable')
    )

    getApplicationHealth.mockRejectedValueOnce(
      new Error('Application unavailable')
    )

    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.incidents).toBeNull()
    expect(result.current.application).toBeNull()

    expect(result.current.metrics).toEqual(
      metricsData
    )

    expect(result.current.error).toBe(
      'Unavailable: Incident statistics, Application health'
    )
  })

  it('handles complete API failure', async () => {
    getMetrics.mockRejectedValueOnce(
      new Error('Failed')
    )

    getIncidentSummary.mockRejectedValueOnce(
      new Error('Failed')
    )

    getAnalysisStatistics.mockRejectedValueOnce(
      new Error('Failed')
    )

    getApplicationHealth.mockRejectedValueOnce(
      new Error('Failed')
    )

    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.metrics).toBeNull()
    expect(result.current.incidents).toBeNull()
    expect(result.current.analyses).toBeNull()
    expect(result.current.application).toBeNull()

    expect(result.current.error).toBe(
      'Unavailable: System metrics, Incident statistics, AI statistics, Application health'
    )

    expect(result.current.loading).toBe(false)
    expect(result.current.lastUpdated).toBeNull()
  })

  it('handles unexpected synchronous errors', async () => {
    getMetrics.mockImplementationOnce(() => {
      throw new Error('Unexpected error')
    })

    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Unable to retrieve dashboard data'
    )

    expect(result.current.loading).toBe(false)
  })

  it('automatically polls APIs every five seconds', async () => {
    renderHook(() => useDashboardData())

    await settleRequests()

    expect(getMetrics).toHaveBeenCalledTimes(1)

    await advancePolling(4999)

    expect(getMetrics).toHaveBeenCalledTimes(1)

    await advancePolling(1)

    expect(getMetrics).toHaveBeenCalledTimes(2)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(2)

    expect(
      getAnalysisStatistics
    ).toHaveBeenCalledTimes(2)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(2)
  })

  it('recovers successfully after an API failure', async () => {
    getMetrics.mockRejectedValueOnce(
      new Error('Temporary failure')
    )

    const { result } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Unavailable: System metrics'
    )

    expect(result.current.metrics).toBeNull()

    await advancePolling()

    expect(result.current.error).toBeNull()

    expect(result.current.metrics).toEqual(
      metricsData
    )

    expect(result.current.lastUpdated).toEqual(
      new Date('2026-12-15T13:00:05Z')
    )
  })

  it('clears polling timers when unmounted', async () => {
    const { unmount } = renderHook(
      () => useDashboardData()
    )

    await settleRequests()

    expect(getMetrics).toHaveBeenCalledTimes(1)

    unmount()

    await advancePolling(15000)

    expect(getMetrics).toHaveBeenCalledTimes(1)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(1)
  })

  it('does not schedule polling after unmounting during a request', async () => {
    let resolveMetrics

    getMetrics.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveMetrics = resolve
      })
    )

    const { unmount } = renderHook(
      () => useDashboardData()
    )

    expect(getMetrics).toHaveBeenCalledTimes(1)

    unmount()

    await act(async () => {
      resolveMetrics(metricsData)
    })

    await advancePolling(15000)

    expect(getMetrics).toHaveBeenCalledTimes(1)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)
  })

})