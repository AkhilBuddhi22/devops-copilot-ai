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

import useApplicationHealth from '../hooks/useApplicationHealth'

import {
  getApplicationHealth,
} from '../services/api'

// ==========================================
// MOCK APPLICATION HEALTH API
// ==========================================

vi.mock('../services/api', () => ({
  getApplicationHealth: vi.fn(),
}))

// ==========================================
// TEST FIXTURES
// ==========================================

const healthyResponse = {
  timestamp: '2026-12-16T11:00:00+05:30',
  application: 'DevOps Copilot AI',
  url: 'http://127.0.0.1:8000/health',
  status: 'HEALTHY',
  status_code: 200,
  response_time_ms: 20,
  message: 'Application is running normally',
}

const warningResponse = {
  ...healthyResponse,
  status: 'WARNING',
  response_time_ms: 650,
  message: 'Application response is slow',
}

const downResponse = {
  ...healthyResponse,
  status: 'DOWN',
  status_code: 503,
  response_time_ms: 100,
  message: 'Unexpected HTTP status 503',
}

const connectionFailure = {
  ...healthyResponse,
  status: 'DOWN',
  status_code: null,
  response_time_ms: null,
  message: 'Unable to connect to application',
}

// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.useFakeTimers()

  getApplicationHealth.mockReset()

  getApplicationHealth.mockResolvedValue(
    healthyResponse
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()
})

// ==========================================
// TEST HELPERS
// ==========================================

async function advanceTime(milliseconds) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(
      milliseconds
    )
  })
}

async function initializeHook() {
  const hook = renderHook(
    () => useApplicationHealth()
  )

  await advanceTime(0)

  return hook
}

async function refreshHealth(result) {
  await act(async () => {
    await result.current.refresh()
  })
}

// ==========================================
// INITIALIZATION — 5 TESTS
// ==========================================

describe('Application health initialization', () => {

  it('starts in a loading state', () => {
    const { result } = renderHook(
      () => useApplicationHealth()
    )

    expect(result.current.loading).toBe(true)

    expect(result.current.application).toBeNull()

    expect(result.current.history).toEqual([])

    expect(result.current.currentStatus).toBe(
      'UNKNOWN'
    )
  })

  it('retrieves application health on mount', async () => {
    const { result } = await initializeHook()

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)

    expect(result.current.application).toEqual(
      healthyResponse
    )

    expect(result.current.loading).toBe(false)
  })

  it('exposes monitoring configuration', async () => {
    const { result } = await initializeHook()

    expect(result.current.refreshInterval).toBe(
      5000
    )

    expect(result.current.historyLimit).toBe(60)
  })

  it('records the first health observation', async () => {
    const { result } = await initializeHook()

    expect(result.current.history).toHaveLength(1)

    expect(result.current.history[0]).toEqual({
      ...healthyResponse,
      check_id: 1,
    })
  })

  it('records the last successful update time', async () => {
    const { result } = await initializeHook()

    expect(result.current.lastUpdated).toBeInstanceOf(
      Date
    )
  })

})

// ==========================================
// HEALTH STATUS — 4 TESTS
// ==========================================

describe('Application health status', () => {

  it('recognizes a healthy application', async () => {
    const { result } = await initializeHook()

    expect(result.current.currentStatus).toBe(
      'HEALTHY'
    )

    expect(
      result.current.statistics.healthyChecks
    ).toBe(1)
  })

  it('recognizes a slow application', async () => {
    getApplicationHealth.mockResolvedValue(
      warningResponse
    )

    const { result } = await initializeHook()

    expect(result.current.currentStatus).toBe(
      'WARNING'
    )

    expect(
      result.current.statistics.warningChecks
    ).toBe(1)

    expect(
      result.current.statistics.availability
    ).toBe(100)
  })

  it('recognizes an unavailable application', async () => {
    getApplicationHealth.mockResolvedValue(
      downResponse
    )

    const { result } = await initializeHook()

    expect(result.current.currentStatus).toBe(
      'DOWN'
    )

    expect(
      result.current.statistics.failedChecks
    ).toBe(1)

    expect(
      result.current.statistics.availability
    ).toBe(0)
  })

  it('accepts connection failures without HTTP status or latency', async () => {
    getApplicationHealth.mockResolvedValue(
      connectionFailure
    )

    const { result } = await initializeHook()

    expect(result.current.currentStatus).toBe(
      'DOWN'
    )

    expect(
      result.current.application.status_code
    ).toBeNull()

    expect(
      result.current.application.response_time_ms
    ).toBeNull()

    expect(result.current.error).toBeNull()
  })

})

// ==========================================
// SESSION STATISTICS — 4 TESTS
// ==========================================

describe('Application health session statistics', () => {

  it('calculates availability across mixed observations', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockResolvedValueOnce(warningResponse)
      .mockResolvedValueOnce(downResponse)

    const { result } = await initializeHook()

    await refreshHealth(result)
    await refreshHealth(result)

    const statistics = result.current.statistics

    expect(statistics.totalChecks).toBe(3)
    expect(statistics.healthyChecks).toBe(1)
    expect(statistics.warningChecks).toBe(1)
    expect(statistics.failedChecks).toBe(1)
    expect(statistics.availableChecks).toBe(2)

    expect(statistics.availability).toBeCloseTo(
      66.6667,
      3
    )
  })

  it('calculates average minimum and maximum latency', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockResolvedValueOnce({
        ...healthyResponse,
        response_time_ms: 40,
      })
      .mockResolvedValueOnce({
        ...healthyResponse,
        response_time_ms: 60,
      })

    const { result } = await initializeHook()

    await refreshHealth(result)
    await refreshHealth(result)

    const statistics = result.current.statistics

    expect(statistics.latencySamples).toBe(3)
    expect(statistics.averageResponseTime).toBe(40)
    expect(statistics.minimumResponseTime).toBe(20)
    expect(statistics.maximumResponseTime).toBe(60)
  })

  it('excludes DOWN observations from latency statistics', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockResolvedValueOnce(downResponse)

    const { result } = await initializeHook()

    await refreshHealth(result)

    const statistics = result.current.statistics

    expect(statistics.totalChecks).toBe(2)
    expect(statistics.latencySamples).toBe(1)
    expect(statistics.averageResponseTime).toBe(20)
    expect(statistics.minimumResponseTime).toBe(20)
    expect(statistics.maximumResponseTime).toBe(20)
  })

  it('returns null latency statistics when no available samples exist', async () => {
    getApplicationHealth.mockResolvedValue(
      connectionFailure
    )

    const { result } = await initializeHook()

    const statistics = result.current.statistics

    expect(statistics.latencySamples).toBe(0)
    expect(statistics.averageResponseTime).toBeNull()
    expect(statistics.minimumResponseTime).toBeNull()
    expect(statistics.maximumResponseTime).toBeNull()
  })

})

// ==========================================
// POLLING AND REFRESH — 5 TESTS
// ==========================================

describe('Application health polling and refresh', () => {

  it('automatically polls after five seconds', async () => {
    await initializeHook()

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)

    await advanceTime(4999)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)

    await advanceTime(1)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(2)
  })

  it('supports immediate manual refresh', async () => {
    const { result } = await initializeHook()

    await refreshHealth(result)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(2)

    expect(
      result.current.statistics.totalChecks
    ).toBe(2)
  })

  it('reschedules polling after manual refresh', async () => {
    const { result } = await initializeHook()

    await advanceTime(3000)

    await refreshHealth(result)

    await advanceTime(2000)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(2)

    await advanceTime(3000)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(3)
  })

  it('prevents overlapping health requests', async () => {
    let resolveRequest

    getApplicationHealth.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      })
    )

    const { result } = renderHook(
      () => useApplicationHealth()
    )

    await advanceTime(0)

    expect(result.current.refreshing).toBe(true)

    let refreshResult

    await act(async () => {
      refreshResult = await result.current.refresh()
    })

    expect(refreshResult).toBe(false)

    await advanceTime(10000)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveRequest(healthyResponse)
    })

    expect(result.current.refreshing).toBe(false)

    expect(
      result.current.statistics.totalChecks
    ).toBe(1)
  })

  it('stops scheduled polling after unmount', async () => {
    const { unmount } = await initializeHook()

    unmount()

    await advanceTime(30000)

    expect(
      getApplicationHealth
    ).toHaveBeenCalledTimes(1)
  })

})

// ==========================================
// ERROR HANDLING AND RECOVERY — 5 TESTS
// ==========================================

describe('Application health error handling', () => {

  it('reports UNKNOWN when the monitoring API fails', async () => {
    getApplicationHealth.mockRejectedValue(
      new Error('Network Error')
    )

    const { result } = await initializeHook()

    expect(result.current.currentStatus).toBe(
      'UNKNOWN'
    )

    expect(result.current.error).toBe(
      'Network Error'
    )

    expect(result.current.loading).toBe(false)

    expect(
      result.current.statistics.monitoringErrors
    ).toBe(1)

    expect(
      result.current.statistics.failedChecks
    ).toBe(0)

    expect(
      result.current.statistics.availability
    ).toBeNull()
  })

  it('preserves previous observations after monitoring failure', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockRejectedValueOnce(
        new Error('Backend unavailable')
      )

    const { result } = await initializeHook()

    await refreshHealth(result)

    expect(result.current.currentStatus).toBe(
      'UNKNOWN'
    )

    expect(result.current.application).toEqual(
      healthyResponse
    )

    expect(result.current.history).toHaveLength(1)

    expect(
      result.current.statistics.totalChecks
    ).toBe(1)

    expect(
      result.current.statistics.availability
    ).toBe(100)
  })

  it('automatically recovers after monitoring failure', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockRejectedValueOnce(
        new Error('Backend stopped')
      )
      .mockResolvedValueOnce(healthyResponse)

    const { result } = await initializeHook()

    await advanceTime(5000)

    expect(result.current.currentStatus).toBe(
      'UNKNOWN'
    )

    await advanceTime(5000)

    expect(result.current.currentStatus).toBe(
      'HEALTHY'
    )

    expect(result.current.error).toBeNull()

    expect(result.current.history).toHaveLength(2)

    expect(
      result.current.statistics.totalChecks
    ).toBe(2)

    expect(
      result.current.statistics.monitoringErrors
    ).toBe(1)
  })

  it('rejects invalid application health responses', async () => {
    getApplicationHealth.mockResolvedValue({
      status: 'INVALID',
    })

    const { result } = await initializeHook()

    expect(result.current.error).toBe(
      'Invalid application health response'
    )

    expect(result.current.currentStatus).toBe(
      'UNKNOWN'
    )

    expect(result.current.history).toEqual([])

    expect(
      result.current.statistics.totalChecks
    ).toBe(0)
  })

  it('uses detailed backend error messages when available', async () => {
    getApplicationHealth.mockRejectedValue({
      response: {
        data: {
          detail: 'Monitoring service unavailable',
        },
      },
    })

    const { result } = await initializeHook()

    expect(result.current.error).toBe(
      'Monitoring service unavailable'
    )
  })

})

// ==========================================
// HISTORY MANAGEMENT — 2 TESTS
// ==========================================

describe('Application health history management', () => {

  it('retains only the latest 60 observations', async () => {
    const { result } = await initializeHook()

    for (let index = 0; index < 64; index += 1) {
      await refreshHealth(result)
    }

    expect(result.current.history).toHaveLength(60)

    expect(
      result.current.history[0].check_id
    ).toBe(6)

    expect(
      result.current.history[59].check_id
    ).toBe(65)

    expect(
      result.current.statistics.totalChecks
    ).toBe(65)

    expect(
      result.current.statistics.healthyChecks
    ).toBe(65)
  })

  it('starts a new session after remounting', async () => {
    const firstHook = await initializeHook()

    await refreshHealth(firstHook.result)

    expect(
      firstHook.result.current.statistics.totalChecks
    ).toBe(2)

    firstHook.unmount()

    const secondHook = await initializeHook()

    expect(
      secondHook.result.current.statistics.totalChecks
    ).toBe(1)

    expect(
      secondHook.result.current.history
    ).toHaveLength(1)

    expect(
      secondHook.result.current.history[0].check_id
    ).toBe(1)
  })

})