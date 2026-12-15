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

import useIncidents from '../hooks/useIncidents'

import {
  getIncidents,
  getIncidentSummary,
  detectIncidents,
} from '../services/api'


// ==========================================
// MOCK API SERVICES
// ==========================================

vi.mock('../services/api', () => ({
  getIncidents: vi.fn(),
  getIncidentSummary: vi.fn(),
  detectIncidents: vi.fn(),
}))


// ==========================================
// MOCK INCIDENT DATA
// ==========================================

const incidentRecords = [
  {
    incident_id: 'INC-TEST-001',
    resource: 'CPU',
    severity: 'CRITICAL',
    status: 'OPEN',
    current_value: 95,
    threshold: 90,
  },
  {
    incident_id: 'INC-TEST-002',
    resource: 'Memory',
    severity: 'WARNING',
    status: 'OPEN',
    current_value: 82,
    threshold: 75,
  },
]

const incidentResponse = {
  total_incidents: 2,
  incidents: incidentRecords,
}

const summaryResponse = {
  total_incidents: 2,
  open_incidents: 2,
  resolved_incidents: 0,
  critical_incidents: 1,
  warning_incidents: 1,
}


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(
    new Date('2026-12-15T13:00:00Z')
  )

  getIncidents.mockReset()
  getIncidentSummary.mockReset()
  detectIncidents.mockReset()

  getIncidents.mockResolvedValue(
    incidentResponse
  )

  getIncidentSummary.mockResolvedValue(
    summaryResponse
  )

  detectIncidents.mockResolvedValue({
    message: 'Detection completed',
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
  milliseconds = 10000
) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(
      milliseconds
    )
  })
}

async function runDetection(result) {
  await act(async () => {
    await result.current.runDetection()
  })
}


// ==========================================
// INITIALIZATION AND DATA RETRIEVAL
// ==========================================

describe('useIncidents initialization', () => {

  it('starts with the correct initial state', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    expect(result.current.incidents).toEqual([])
    expect(result.current.summary).toBeNull()
    expect(result.current.loading).toBe(true)
    expect(result.current.detecting).toBe(false)
    expect(result.current.error).toBeNull()
    expect(result.current.detectionError).toBeNull()
    expect(result.current.successMessage).toBeNull()
    expect(result.current.lastUpdated).toBeNull()

    await settleRequests()
  })

  it('requests incidents and summary on mount', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(getIncidents).toHaveBeenCalledTimes(1)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(1)

    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('stores incident records successfully', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.incidents).toEqual(
      incidentRecords
    )
  })

  it('stores incident summary successfully', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.summary).toEqual(
      summaryResponse
    )
  })

  it('updates the last successful refresh timestamp', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.lastUpdated).toEqual(
      new Date('2026-12-15T13:00:00Z')
    )
  })

})


// ==========================================
// ERROR HANDLING AND RECOVERY
// ==========================================

describe('useIncidents error handling', () => {

  it('handles incident retrieval failure', async () => {
    getIncidents.mockRejectedValueOnce(
      new Error('Incidents unavailable')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Incidents unavailable'
    )

    expect(result.current.incidents).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.lastUpdated).toBeNull()
  })

  it('handles incident summary failure', async () => {
    getIncidentSummary.mockRejectedValueOnce(
      new Error('Summary unavailable')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Summary unavailable'
    )

    expect(result.current.summary).toBeNull()
    expect(result.current.loading).toBe(false)
  })

  it('rejects an invalid incident response', async () => {
    getIncidents.mockResolvedValueOnce({
      incidents: 'invalid response',
    })

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Invalid incident response received'
    )

    expect(result.current.incidents).toEqual([])
  })

  it('uses a fallback error message when needed', async () => {
    getIncidents.mockRejectedValueOnce(
      new Error('')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Unable to retrieve incident data'
    )
  })

  it('recovers after a temporary API failure', async () => {
    getIncidents.mockRejectedValueOnce(
      new Error('Temporary failure')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    expect(result.current.error).toBe(
      'Temporary failure'
    )

    await advancePolling()

    expect(result.current.error).toBeNull()

    expect(result.current.incidents).toEqual(
      incidentRecords
    )

    expect(result.current.lastUpdated).toEqual(
      new Date('2026-12-15T13:00:10Z')
    )
  })

})


// ==========================================
// POLLING AND LIFECYCLE
// ==========================================

describe('useIncidents polling', () => {

  it('automatically refreshes every ten seconds', async () => {
    renderHook(() => useIncidents())

    await settleRequests()

    expect(getIncidents).toHaveBeenCalledTimes(1)

    await advancePolling(9999)

    expect(getIncidents).toHaveBeenCalledTimes(1)

    await advancePolling(1)

    expect(getIncidents).toHaveBeenCalledTimes(2)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(2)
  })

  it('supports manual incident refresh', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    let refreshed

    await act(async () => {
      refreshed =
        await result.current.fetchIncidents()
    })

    expect(refreshed).toBe(true)

    expect(getIncidents).toHaveBeenCalledTimes(2)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(2)
  })

  it('prevents overlapping incident requests', async () => {
    let resolveRequest

    getIncidents.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve
      })
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    let refreshed

    await act(async () => {
      refreshed =
        await result.current.fetchIncidents()
    })

    expect(refreshed).toBe(false)

    expect(getIncidents).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveRequest(incidentResponse)
    })

    expect(result.current.loading).toBe(false)
  })

  it('stops polling and manual refresh after unmount', async () => {
    const { result, unmount } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    const fetchIncidents =
      result.current.fetchIncidents

    unmount()

    await advancePolling(30000)

    expect(await fetchIncidents()).toBe(false)

    expect(getIncidents).toHaveBeenCalledTimes(1)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// MANUAL INCIDENT DETECTION
// ==========================================

describe('useIncidents manual detection', () => {

  it('successfully triggers incident detection', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(detectIncidents).toHaveBeenCalledTimes(1)

    expect(result.current.successMessage).toBe(
      'Incident detection completed successfully.'
    )

    expect(result.current.detectionError).toBeNull()
    expect(result.current.detecting).toBe(false)
  })

  it('refreshes incident records after detection', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    getIncidents.mockResolvedValueOnce({
      total_incidents: 0,
      incidents: [],
    })

    getIncidentSummary.mockResolvedValueOnce({
      total_incidents: 0,
      open_incidents: 0,
      resolved_incidents: 0,
      critical_incidents: 0,
      warning_incidents: 0,
    })

    await runDetection(result)

    expect(getIncidents).toHaveBeenCalledTimes(2)

    expect(
      getIncidentSummary
    ).toHaveBeenCalledTimes(2)

    expect(result.current.incidents).toEqual([])

    expect(
      result.current.summary.total_incidents
    ).toBe(0)
  })

  it('exposes the detecting state during detection', async () => {
    let resolveDetection
    let pendingDetection

    detectIncidents.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDetection = resolve
      })
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    act(() => {
      pendingDetection =
        result.current.runDetection()
    })

    expect(result.current.detecting).toBe(true)

    await act(async () => {
      resolveDetection({
        message: 'Completed',
      })

      await pendingDetection
    })

    expect(result.current.detecting).toBe(false)
  })

  it('handles manual detection failure', async () => {
    detectIncidents.mockRejectedValueOnce(
      new Error('Detection unavailable')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(result.current.detectionError).toBe(
      'Detection unavailable'
    )

    expect(result.current.successMessage).toBeNull()
    expect(result.current.detecting).toBe(false)

    expect(getIncidents).toHaveBeenCalledTimes(1)
  })

  it('uses a fallback detection error message', async () => {
    detectIncidents.mockRejectedValueOnce(
      new Error('')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(result.current.detectionError).toBe(
      'Incident detection failed'
    )
  })

  it('prevents duplicate detection requests', async () => {
    let resolveDetection
    let pendingDetection

    detectIncidents.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDetection = resolve
      })
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    act(() => {
      pendingDetection =
        result.current.runDetection()
    })

    await act(async () => {
      await result.current.runDetection()
    })

    expect(detectIncidents).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveDetection({
        message: 'Completed',
      })

      await pendingDetection
    })

    expect(result.current.detecting).toBe(false)
  })

  it('does not refresh after unmounting during detection', async () => {
    let resolveDetection
    let pendingDetection

    detectIncidents.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDetection = resolve
      })
    )

    const { result, unmount } = renderHook(
      () => useIncidents()
    )

    await settleRequests()

    act(() => {
      pendingDetection =
        result.current.runDetection()
    })

    unmount()

    await act(async () => {
      resolveDetection({
        message: 'Completed',
      })

      await pendingDetection
    })

    expect(detectIncidents).toHaveBeenCalledTimes(1)

    expect(getIncidents).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// FEEDBACK MESSAGE MANAGEMENT
// ==========================================

describe('useIncidents feedback messages', () => {

  it('clears the detection success message', async () => {
    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(result.current.successMessage).not.toBeNull()

    act(() => {
      result.current.clearMessages()
    })

    expect(result.current.successMessage).toBeNull()
    expect(result.current.detectionError).toBeNull()
  })

  it('clears the detection error message', async () => {
    detectIncidents.mockRejectedValueOnce(
      new Error('Detection failed')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(result.current.detectionError).not.toBeNull()

    act(() => {
      result.current.clearMessages()
    })

    expect(result.current.detectionError).toBeNull()
    expect(result.current.successMessage).toBeNull()
  })

  it('clears previous errors after successful detection', async () => {
    detectIncidents.mockRejectedValueOnce(
      new Error('Temporary detection failure')
    )

    const { result } = renderHook(
      () => useIncidents()
    )

    await settleRequests()
    await runDetection(result)

    expect(result.current.detectionError).toBe(
      'Temporary detection failure'
    )

    await runDetection(result)

    expect(result.current.detectionError).toBeNull()

    expect(result.current.successMessage).toBe(
      'Incident detection completed successfully.'
    )

    expect(detectIncidents).toHaveBeenCalledTimes(2)
  })

})