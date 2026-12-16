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
  waitFor,
  act,
  cleanup,
} from '@testing-library/react'

import useSystemLogs from '../hooks/useSystemLogs'

import { getLogs } from '../services/api'

// ==========================================
// MOCK API
// ==========================================

vi.mock('../services/api', () => ({
  getLogs: vi.fn(),
}))

// ==========================================
// TEST FIXTURES
// ==========================================

const sampleLogs = [
  {
    timestamp: '2026-12-16 12:00:01',
    level: 'DEBUG',
    message: 'Debug information',
  },
  {
    timestamp: '2026-12-16 12:00:02',
    level: 'INFO',
    message: 'Application started',
  },
  {
    timestamp: '2026-12-16 12:00:03',
    level: 'WARNING',
    message: 'High memory utilization',
  },
  {
    timestamp: '2026-12-16 12:00:04',
    level: 'ERROR',
    message: 'Application connection failed',
  },
  {
    timestamp: '2026-12-16 12:00:05',
    level: 'CRITICAL',
    message: 'Service unavailable',
  },
]

function createResponse(logs = sampleLogs) {
  return {
    total_logs: logs.length,
    logs,
  }
}

async function renderLoadedHook() {
  const hook = renderHook(() => useSystemLogs())

  await waitFor(() => {
    expect(hook.result.current.loading).toBe(false)
  })

  return hook
}

// ==========================================
// TEST LIFECYCLE
// ==========================================

beforeEach(() => {
  vi.resetAllMocks()

  getLogs.mockResolvedValue(createResponse())
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

// ==========================================
// INITIALIZATION TESTS (5)
// ==========================================

describe('System Logs initialization', () => {
  it('starts in a loading state', () => {
    const { result } = renderHook(
      () => useSystemLogs()
    )

    expect(result.current.loading).toBe(true)
    expect(result.current.logs).toEqual([])
  })

  it('starts with pending monitoring status', () => {
    const { result } = renderHook(
      () => useSystemLogs()
    )

    expect(
      result.current.monitoringStatus
    ).toBe('PENDING')
  })

  it('retrieves up to 200 log entries', async () => {
    await renderLoadedHook()

    expect(getLogs).toHaveBeenCalledWith(200)
  })

  it('exposes the monitoring configuration', () => {
    const { result } = renderHook(
      () => useSystemLogs()
    )

    expect(result.current.logLimit).toBe(200)

    expect(
      result.current.refreshInterval
    ).toBe(5000)
  })

  it('becomes active after successful retrieval', async () => {
    const { result } = await renderLoadedHook()

    expect(result.current.loading).toBe(false)

    expect(
      result.current.monitoringStatus
    ).toBe('ACTIVE')

    expect(result.current.error).toBeNull()

    expect(
      result.current.lastUpdated
    ).toBeInstanceOf(Date)
  })
})

// ==========================================
// LOG RETRIEVAL TESTS (4)
// ==========================================

describe('System Logs retrieval', () => {
  it('retrieves all returned log entries', async () => {
    const { result } = await renderLoadedHook()

    expect(result.current.logs).toHaveLength(5)
  })

  it('displays the newest log first', async () => {
    const { result } = await renderLoadedHook()

    expect(
      result.current.logs[0].level
    ).toBe('CRITICAL')

    expect(
      result.current.logs[4].level
    ).toBe('DEBUG')
  })

  it('handles an empty log response', async () => {
    getLogs.mockResolvedValue(
      createResponse([])
    )

    const { result } = await renderLoadedHook()

    expect(result.current.logs).toEqual([])

    expect(
      result.current.monitoringStatus
    ).toBe('ACTIVE')

    expect(
      result.current.statistics.totalLogs
    ).toBe(0)
  })

  it('retains only the latest 200 entries', async () => {
    const largeSnapshot = Array.from(
      { length: 250 },
      (_, index) => ({
        timestamp: '2026-12-16 12:00:00',
        level: 'INFO',
        message: `Log entry ${index}`,
      })
    )

    getLogs.mockResolvedValue(
      createResponse(largeSnapshot)
    )

    const { result } = await renderLoadedHook()

    expect(result.current.logs).toHaveLength(200)

    expect(
      result.current.logs[0].message
    ).toBe('Log entry 249')

    expect(
      result.current.logs[199].message
    ).toBe('Log entry 50')
  })
})

// ==========================================
// STATISTICS TESTS (4)
// ==========================================

describe('System Logs statistics', () => {
  it('calculates the total log count', async () => {
    const { result } = await renderLoadedHook()

    expect(
      result.current.statistics.totalLogs
    ).toBe(5)
  })

  it('counts every supported severity', async () => {
    const { result } = await renderLoadedHook()

    expect(result.current.statistics).toMatchObject({
      debugLogs: 1,
      infoLogs: 1,
      warningLogs: 1,
      errorLogs: 1,
      criticalLogs: 1,
    })
  })

  it('calculates the combined issue count', async () => {
    const { result } = await renderLoadedHook()

    expect(
      result.current.statistics.issueLogs
    ).toBe(3)
  })

  it('reports zero statistics for empty logs', async () => {
    getLogs.mockResolvedValue(
      createResponse([])
    )

    const { result } = await renderLoadedHook()

    expect(result.current.statistics).toEqual({
      totalLogs: 0,
      debugLogs: 0,
      infoLogs: 0,
      warningLogs: 0,
      errorLogs: 0,
      criticalLogs: 0,
      issueLogs: 0,
    })
  })
})

// ==========================================
// RESPONSE VALIDATION TESTS (4)
// ==========================================

describe('System Logs response validation', () => {
  it('rejects a null response', async () => {
    getLogs.mockResolvedValue(null)

    const { result } = await renderLoadedHook()

    expect(result.current.error).toBe(
      'Invalid system logs response'
    )
  })

  it('rejects a missing logs array', async () => {
    getLogs.mockResolvedValue({
      total_logs: 5,
    })

    const { result } = await renderLoadedHook()

    expect(result.current.error).toBe(
      'Invalid system logs response'
    )
  })

  it('rejects inconsistent log counts', async () => {
    getLogs.mockResolvedValue({
      total_logs: 100,
      logs: sampleLogs,
    })

    const { result } = await renderLoadedHook()

    expect(result.current.error).toBe(
      'Invalid system logs response'
    )
  })

  it('rejects invalid log entries', async () => {
    getLogs.mockResolvedValue(
      createResponse([
        {
          timestamp: '2026-12-16 12:00:00',
          level: 'INVALID',
          message: 'Invalid log',
        },
      ])
    )

    const { result } = await renderLoadedHook()

    expect(result.current.error).toBe(
      'Invalid system logs response'
    )

    expect(result.current.logs).toEqual([])
  })
})

// ==========================================
// REFRESH TESTS (3)
// ==========================================

describe('System Logs refresh', () => {
  it('supports manual refresh', async () => {
    const { result } = await renderLoadedHook()

    await act(async () => {
      await result.current.refresh()
    })

    expect(getLogs).toHaveBeenCalledTimes(2)
  })

  it('replaces the snapshot instead of appending duplicates', async () => {
    const { result } = await renderLoadedHook()

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.logs).toHaveLength(5)
  })

  it('updates statistics after refresh', async () => {
    const { result } = await renderLoadedHook()

    getLogs.mockResolvedValue(
      createResponse([sampleLogs[1]])
    )

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.statistics).toMatchObject({
      totalLogs: 1,
      infoLogs: 1,
      issueLogs: 0,
    })
  })
})

// ==========================================
// ERROR AND RECOVERY TESTS (3)
// ==========================================

describe('System Logs error handling', () => {
  it('reports unavailable monitoring after a network error', async () => {
    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    const { result } = await renderLoadedHook()

    expect(result.current.error).toBe(
      'Network Error'
    )

    expect(
      result.current.monitoringStatus
    ).toBe('UNAVAILABLE')
  })

  it('preserves previous logs and statistics after a failed refresh', async () => {
    const { result } = await renderLoadedHook()

    const previousLogs = result.current.logs

    const previousStatistics =
      result.current.statistics

    const previousUpdated =
      result.current.lastUpdated

    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.logs).toEqual(
      previousLogs
    )

    expect(result.current.statistics).toEqual(
      previousStatistics
    )

    expect(result.current.lastUpdated).toBe(
      previousUpdated
    )

    expect(
      result.current.monitoringStatus
    ).toBe('UNAVAILABLE')
  })

  it('recovers after a successful request', async () => {
    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    const { result } = await renderLoadedHook()

    getLogs.mockResolvedValue(
      createResponse()
    )

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.error).toBeNull()

    expect(
      result.current.monitoringStatus
    ).toBe('ACTIVE')

    expect(result.current.logs).toHaveLength(5)
  })
})

// ==========================================
// POLLING LIFECYCLE TESTS (2)
// ==========================================

describe('System Logs polling lifecycle', () => {
  it('automatically refreshes after five seconds', async () => {
    vi.useFakeTimers()

    renderHook(() => useSystemLogs())

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(getLogs).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4999)
    })

    expect(getLogs).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })

    expect(getLogs).toHaveBeenCalledTimes(2)
  })

  it('stops polling after unmounting', async () => {
    vi.useFakeTimers()

    const { unmount } = renderHook(
      () => useSystemLogs()
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(getLogs).toHaveBeenCalledTimes(1)

    unmount()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000)
    })

    expect(getLogs).toHaveBeenCalledTimes(1)
  })
})