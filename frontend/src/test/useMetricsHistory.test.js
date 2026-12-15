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

import useMetricsHistory from '../hooks/useMetricsHistory'

import {
  getMetricsHistory,
} from '../services/api'


// ==========================================
// MOCK API SERVICE
// ==========================================

vi.mock('../services/api', () => ({
  getMetricsHistory: vi.fn(),
}))


// ==========================================
// MOCK HISTORICAL METRICS
// ==========================================

const NOW = '2026-12-15T13:00:00Z'

function createRecord(id, timestamp, overrides = {}) {
  return {
    id,
    timestamp,
    cpu_usage: 45,
    memory_usage: 65,
    disk_usage: 70,
    cpu_status: 'NORMAL',
    memory_status: 'NORMAL',
    disk_status: 'NORMAL',
    overall_status: 'HEALTHY',
    ...overrides,
  }
}

const records = [
  createRecord(3, '2026-12-15T12:59:00Z'),
  createRecord(1, '2026-12-15T12:50:00Z'),
  createRecord(2, '2026-12-15T12:55:00Z'),
]

function mockHistory(history) {
  getMetricsHistory.mockResolvedValueOnce({
    metrics_history: history,
  })
}


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(new Date(NOW))

  getMetricsHistory.mockReset()

  getMetricsHistory.mockResolvedValue({
    metrics_history: records,
  })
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

async function advancePolling(
  milliseconds = 5000
) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(
      milliseconds
    )
  })
}


// ==========================================
// INITIALIZATION AND API RETRIEVAL
// ==========================================

describe('useMetricsHistory initialization', () => {

  it('starts with the correct initial state', async () => {
    const { result } = renderHook(
      () => useMetricsHistory()
    )

    expect(result.current.history).toEqual([])
    expect(result.current.loading).toBe(true)
    expect(result.current.error).toBeNull()
    expect(result.current.lastUpdated).toBeNull()

    await settleRequests()
  })

  it('requests historical metrics with limit 1000', async () => {
    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)

    expect(getMetricsHistory).toHaveBeenCalledWith(
      1000
    )

    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('updates the last successful refresh timestamp', async () => {
    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.lastUpdated).toEqual(
      new Date(NOW)
    )
  })

  it('handles an empty historical metrics response', async () => {
    mockHistory([])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.history).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

})


// ==========================================
// DATA TRANSFORMATION AND SORTING
// ==========================================

describe('useMetricsHistory data transformation', () => {

  it('maps backend fields into chart-friendly fields', async () => {
    mockHistory([
      createRecord(
        1,
        '2026-12-15T12:59:00Z'
      ),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.history[0]).toEqual({
      id: 1,
      timestamp: '2026-12-15T12:59:00Z',
      time: new Date(
        '2026-12-15T12:59:00Z'
      ).getTime(),
      cpu: 45,
      memory: 65,
      disk: 70,
      cpuStatus: 'NORMAL',
      memoryStatus: 'NORMAL',
      diskStatus: 'NORMAL',
      overallStatus: 'HEALTHY',
    })
  })

  it('preserves warning and critical metric statuses', async () => {
    mockHistory([
      createRecord(
        1,
        '2026-12-15T12:59:00Z',
        {
          cpu_usage: 95,
          memory_usage: 82,
          cpu_status: 'CRITICAL',
          memory_status: 'WARNING',
          overall_status: 'CRITICAL',
        }
      ),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    const record = result.current.history[0]

    expect(record.cpu).toBe(95)
    expect(record.memory).toBe(82)
    expect(record.cpuStatus).toBe('CRITICAL')
    expect(record.memoryStatus).toBe('WARNING')
    expect(record.overallStatus).toBe('CRITICAL')
  })

  it('sorts historical records chronologically', async () => {
    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([1, 2, 3])
  })

  it('sorts records by ID when timestamps are identical', async () => {
    mockHistory([
      createRecord(3, '2026-12-15T12:59:00Z'),
      createRecord(1, '2026-12-15T12:59:00Z'),
      createRecord(2, '2026-12-15T12:59:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([1, 2, 3])
  })

})


// ==========================================
// TIME-RANGE FILTERING
// ==========================================

describe('useMetricsHistory time filtering', () => {

  it('uses a default time range of fifteen minutes', async () => {
    mockHistory([
      createRecord(1, '2026-12-15T12:40:00Z'),
      createRecord(2, '2026-12-15T12:50:00Z'),
      createRecord(3, '2026-12-15T12:59:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2, 3])
  })

  it('supports a five-minute time range', async () => {
    const { result } = renderHook(
      () => useMetricsHistory(5)
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2, 3])
  })

  it('supports a sixty-minute time range', async () => {
    mockHistory([
      createRecord(1, '2026-12-15T11:50:00Z'),
      createRecord(2, '2026-12-15T12:10:00Z'),
      createRecord(3, '2026-12-15T12:50:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory(60)
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2, 3])
  })

  it('includes records exactly at the cutoff and current time', async () => {
    mockHistory([
      createRecord(1, '2026-12-15T12:44:59Z'),
      createRecord(2, '2026-12-15T12:45:00Z'),
      createRecord(3, '2026-12-15T13:00:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory(15)
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2, 3])
  })

  it('excludes records with future timestamps', async () => {
    mockHistory([
      createRecord(1, '2026-12-15T12:59:00Z'),
      createRecord(2, '2026-12-15T13:01:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([1])
  })

  it('excludes records with invalid timestamps', async () => {
    mockHistory([
      createRecord(1, 'invalid timestamp'),
      createRecord(2, '2026-12-15T12:59:00Z'),
    ])

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2])

    expect(result.current.error).toBeNull()
  })

})


// ==========================================
// ERROR HANDLING AND RECOVERY
// ==========================================

describe('useMetricsHistory error handling', () => {

  it('rejects an invalid historical metrics response', async () => {
    getMetricsHistory.mockResolvedValueOnce({
      metrics_history: 'invalid response',
    })

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Invalid historical metrics response'
    )

    expect(result.current.history).toEqual([])
    expect(result.current.loading).toBe(false)
  })

  it('handles API failures', async () => {
    getMetricsHistory.mockRejectedValueOnce(
      new Error('History unavailable')
    )

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'History unavailable'
    )

    expect(result.current.loading).toBe(false)
    expect(result.current.lastUpdated).toBeNull()
  })

  it('uses a fallback error message when needed', async () => {
    getMetricsHistory.mockRejectedValueOnce(
      new Error('')
    )

    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Unable to retrieve historical metrics'
    )
  })

  it('preserves previous data during failure and recovers', async () => {
    const { result } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    const previousHistory = result.current.history

    getMetricsHistory.mockRejectedValueOnce(
      new Error('Temporary failure')
    )

    await advancePolling()

    expect(result.current.error).toBe(
      'Temporary failure'
    )

    expect(result.current.history).toEqual(
      previousHistory
    )

    expect(result.current.lastUpdated).toEqual(
      new Date(NOW)
    )

    await advancePolling()

    expect(result.current.error).toBeNull()

    expect(result.current.history).toHaveLength(3)

    expect(result.current.lastUpdated).toEqual(
      new Date('2026-12-15T13:00:10Z')
    )
  })

})


// ==========================================
// AUTOMATIC POLLING AND LIFECYCLE
// ==========================================

describe('useMetricsHistory polling', () => {

  it('automatically refreshes every five seconds', async () => {
    renderHook(() => useMetricsHistory())

    await settleRequests()

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)

    await advancePolling(4999)

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)

    await advancePolling(1)

    expect(getMetricsHistory).toHaveBeenCalledTimes(2)
  })

  it('refetches data when the selected time range changes', async () => {
    const { result, rerender } = renderHook(
      ({ range }) => useMetricsHistory(range),
      {
        initialProps: {
          range: 15,
        },
      }
    )

    await settleRequests()

    expect(result.current.history).toHaveLength(3)

    rerender({
      range: 5,
    })

    await settleRequests()

    expect(getMetricsHistory).toHaveBeenCalledTimes(2)

    expect(
      result.current.history.map(
        (record) => record.id
      )
    ).toEqual([2, 3])

    await advancePolling()

    expect(getMetricsHistory).toHaveBeenCalledTimes(3)
  })

  it('stops polling when the component unmounts', async () => {
    const { unmount } = renderHook(
      () => useMetricsHistory()
    )

    await settleRequests()

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)

    unmount()

    await advancePolling(20000)

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)
  })

  it('does not restart polling after unmounting during a request', async () => {
    let resolveRequest

    getMetricsHistory.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve
      })
    )

    const { unmount } = renderHook(
      () => useMetricsHistory()
    )

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)

    unmount()

    await act(async () => {
      resolveRequest({
        metrics_history: records,
      })
    })

    await advancePolling(20000)

    expect(getMetricsHistory).toHaveBeenCalledTimes(1)
  })

})