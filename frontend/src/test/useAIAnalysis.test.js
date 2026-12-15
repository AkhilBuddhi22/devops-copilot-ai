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

import useAIAnalysis from '../hooks/useAIAnalysis'

import {
  getIncidentAnalyses,
  generateIncidentAnalysis,
} from '../services/api'


// ==========================================
// MOCK API SERVICES
// ==========================================

vi.mock('../services/api', () => ({
  getIncidentAnalyses: vi.fn(),
  generateIncidentAnalysis: vi.fn(),
}))


// ==========================================
// MOCK AI REPORTS
// ==========================================

const INCIDENT_ID = 'INC-TEST-001'
const OTHER_INCIDENT_ID = 'INC-TEST-002'

const latestReport = {
  analysis_id: 'ANA-TEST-002',
  incident_id: INCIDENT_ID,
  model: 'test-ai-model',
  priority: 'HIGH',
  evidence_coverage: 'HIGH',
  analysis_type: 'EVIDENCE_BASED',
}

const olderReport = {
  analysis_id: 'ANA-TEST-001',
  incident_id: INCIDENT_ID,
  model: 'test-ai-model',
  priority: 'MEDIUM',
  evidence_coverage: 'HIGH',
}

const otherReport = {
  analysis_id: 'ANA-OTHER-001',
  incident_id: OTHER_INCIDENT_ID,
  priority: 'LOW',
}

const newReport = {
  analysis_id: 'ANA-TEST-003',
  incident_id: INCIDENT_ID,
  priority: 'HIGH',
  evidence_coverage: 'HIGH',
}

const reports = [
  latestReport,
  olderReport,
]


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.useFakeTimers()

  getIncidentAnalyses.mockReset()
  generateIncidentAnalysis.mockReset()

  getIncidentAnalyses.mockResolvedValue({
    analyses: reports,
  })

  generateIncidentAnalysis.mockResolvedValue({
    message: 'Analysis generated',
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

async function loadHistory() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
}

async function refreshHistory(result) {
  let refreshed

  await act(async () => {
    refreshed =
      await result.current.refreshHistory()
  })

  return refreshed
}

async function runAnalysis(result) {
  await act(async () => {
    await result.current.runAnalysis()
  })
}

function selectReport(result, report) {
  act(() => {
    result.current.selectAnalysis(report)
  })
}


// ==========================================
// INITIALIZATION AND HISTORY RETRIEVAL
// ==========================================

describe('useAIAnalysis initialization', () => {

  it('starts with the correct initial state', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    expect(result.current.history).toEqual([])
    expect(result.current.selectedReport).toBeNull()
    expect(result.current.selectedAnalysisId).toBeNull()
    expect(result.current.loading).toBe(true)
    expect(result.current.generating).toBe(false)
    expect(result.current.error).toBeNull()
    expect(result.current.generationError).toBeNull()
    expect(result.current.successMessage).toBeNull()

    await loadHistory()
  })

  it('does not request history without an incident ID', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(null)
    )

    await loadHistory()

    expect(getIncidentAnalyses).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
    expect(result.current.history).toEqual([])
  })

  it('requests saved reports with history limit 20', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(getIncidentAnalyses).toHaveBeenCalledWith(
      INCIDENT_ID,
      20
    )

    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('stores saved analysis reports', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.history).toEqual(
      reports
    )
  })

  it('automatically selects the latest report', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.selectedReport).toEqual(
      latestReport
    )

    expect(result.current.selectedAnalysisId).toBe(
      latestReport.analysis_id
    )
  })

  it('handles empty analysis history', async () => {
    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [],
    })

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.history).toEqual([])
    expect(result.current.selectedReport).toBeNull()
    expect(result.current.selectedAnalysisId).toBeNull()
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

})


// ==========================================
// REPORT SELECTION AND REFRESH
// ==========================================

describe('useAIAnalysis report selection', () => {

  it('selects a previously saved report', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, olderReport)

    expect(result.current.selectedReport).toEqual(
      olderReport
    )

    expect(result.current.selectedAnalysisId).toBe(
      olderReport.analysis_id
    )
  })

  it('rejects reports belonging to another incident', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, otherReport)

    expect(result.current.selectedReport).toEqual(
      latestReport
    )
  })

  it('ignores invalid report selections', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, null)

    selectReport(result, {
      incident_id: INCIDENT_ID,
    })

    expect(result.current.selectedReport).toEqual(
      latestReport
    )
  })

  it('preserves the selected report during refresh', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, olderReport)

    expect(
      await refreshHistory(result)
    ).toBe(true)

    expect(getIncidentAnalyses).toHaveBeenCalledTimes(2)

    expect(result.current.selectedReport).toEqual(
      olderReport
    )
  })

  it('selects the latest report when the previous report disappears', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, olderReport)

    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [latestReport],
    })

    await refreshHistory(result)

    expect(result.current.selectedReport).toEqual(
      latestReport
    )
  })

})


// ==========================================
// HISTORY ERROR HANDLING
// ==========================================

describe('useAIAnalysis error handling', () => {

  it('rejects invalid analysis history responses', async () => {
    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: 'invalid response',
    })

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.error).toBe(
      'Invalid analysis history response'
    )

    expect(result.current.loading).toBe(false)
  })

  it('displays readable backend error details', async () => {
    getIncidentAnalyses.mockRejectedValueOnce({
      response: {
        data: {
          detail: 'Incident not found',
        },
      },
      message: 'Request failed',
    })

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.error).toBe(
      'Incident not found'
    )
  })

  it('displays ordinary API error messages', async () => {
    getIncidentAnalyses.mockRejectedValueOnce(
      new Error('Network unavailable')
    )

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.error).toBe(
      'Network unavailable'
    )
  })

  it('uses a fallback history error message', async () => {
    getIncidentAnalyses.mockRejectedValueOnce({})

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.error).toBe(
      'Unable to retrieve AI analysis history'
    )
  })

  it('recovers successfully after a history request failure', async () => {
    getIncidentAnalyses.mockRejectedValueOnce(
      new Error('Temporary failure')
    )

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.error).toBe(
      'Temporary failure'
    )

    expect(
      await refreshHistory(result)
    ).toBe(true)

    expect(result.current.error).toBeNull()

    expect(result.current.history).toEqual(
      reports
    )
  })

})


// ==========================================
// AI ANALYSIS GENERATION
// ==========================================

describe('useAIAnalysis generation', () => {

  it('generates AI analysis for the selected incident', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()
    await runAnalysis(result)

    expect(
      generateIncidentAnalysis
    ).toHaveBeenCalledWith(INCIDENT_ID)

    expect(result.current.successMessage).toBe(
      'AI analysis generated and saved successfully.'
    )

    expect(result.current.generating).toBe(false)
    expect(result.current.generationError).toBeNull()
  })

  it('refreshes history and selects the newly generated report', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    selectReport(result, olderReport)

    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [
        newReport,
        latestReport,
        olderReport,
      ],
    })

    await runAnalysis(result)

    expect(getIncidentAnalyses).toHaveBeenCalledTimes(2)

    expect(result.current.history).toHaveLength(3)

    expect(result.current.selectedReport).toEqual(
      newReport
    )
  })

  it('exposes the generating state during an AI request', async () => {
    let resolveGeneration
    let pendingGeneration

    generateIncidentAnalysis.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveGeneration = resolve
      })
    )

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    act(() => {
      pendingGeneration =
        result.current.runAnalysis()
    })

    expect(result.current.generating).toBe(true)

    await act(async () => {
      resolveGeneration({
        message: 'Completed',
      })

      await pendingGeneration
    })

    expect(result.current.generating).toBe(false)
  })

  it('handles backend AI service errors', async () => {
    generateIncidentAnalysis.mockRejectedValueOnce({
      response: {
        data: {
          detail: 'AI service is temporarily unavailable',
        },
      },
    })

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()
    await runAnalysis(result)

    expect(result.current.generationError).toBe(
      'AI service is temporarily unavailable'
    )

    expect(result.current.successMessage).toBeNull()
    expect(result.current.generating).toBe(false)

    expect(getIncidentAnalyses).toHaveBeenCalledTimes(1)
  })

  it('uses a fallback generation error message', async () => {
    generateIncidentAnalysis.mockRejectedValueOnce({})

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()
    await runAnalysis(result)

    expect(result.current.generationError).toBe(
      'Unable to generate AI analysis'
    )
  })

  it('handles successful generation followed by history refresh failure', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    getIncidentAnalyses.mockRejectedValueOnce(
      new Error('History refresh failed')
    )

    await runAnalysis(result)

    expect(result.current.successMessage).toBe(
      'AI analysis generated. Refresh history to retrieve the report.'
    )

    expect(result.current.error).toBe(
      'History refresh failed'
    )

    expect(result.current.generationError).toBeNull()
    expect(result.current.generating).toBe(false)
  })

  it('prevents duplicate AI generation requests', async () => {
    let resolveGeneration
    let pendingGeneration

    generateIncidentAnalysis.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveGeneration = resolve
      })
    )

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    act(() => {
      pendingGeneration =
        result.current.runAnalysis()
    })

    await act(async () => {
      await result.current.runAnalysis()
    })

    expect(
      generateIncidentAnalysis
    ).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveGeneration({
        message: 'Completed',
      })

      await pendingGeneration
    })

    expect(result.current.generating).toBe(false)
  })

  it('prevents generation without a selected incident', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(null)
    )

    await runAnalysis(result)

    expect(
      generateIncidentAnalysis
    ).not.toHaveBeenCalled()

    expect(
      await refreshHistory(result)
    ).toBe(false)
  })

})


// ==========================================
// SESSION MANAGEMENT AND CLEANUP
// ==========================================

describe('useAIAnalysis session management', () => {

  it('filters reports belonging to other incidents', async () => {
    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [
        latestReport,
        otherReport,
        olderReport,
      ],
    })

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    expect(result.current.history).toEqual(
      reports
    )
  })

  it('loads new history when the selected incident changes', async () => {
    const { result, rerender } = renderHook(
      ({ incidentId }) =>
        useAIAnalysis(incidentId),
      {
        initialProps: {
          incidentId: INCIDENT_ID,
        },
      }
    )

    await loadHistory()

    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [otherReport],
    })

    rerender({
      incidentId: OTHER_INCIDENT_ID,
    })

    expect(result.current.history).toEqual([])

    await loadHistory()

    expect(getIncidentAnalyses).toHaveBeenLastCalledWith(
      OTHER_INCIDENT_ID,
      20
    )

    expect(result.current.history).toEqual([
      otherReport,
    ])

    expect(result.current.selectedReport).toEqual(
      otherReport
    )
  })

  it('ignores outdated history responses after incident switching', async () => {
    let resolveOldRequest

    getIncidentAnalyses.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOldRequest = resolve
      })
    )

    const { result, rerender } = renderHook(
      ({ incidentId }) =>
        useAIAnalysis(incidentId),
      {
        initialProps: {
          incidentId: INCIDENT_ID,
        },
      }
    )

    await loadHistory()

    getIncidentAnalyses.mockResolvedValueOnce({
      analyses: [otherReport],
    })

    rerender({
      incidentId: OTHER_INCIDENT_ID,
    })

    await loadHistory()

    await act(async () => {
      resolveOldRequest({
        analyses: reports,
      })
    })

    expect(result.current.history).toEqual([
      otherReport,
    ])

    expect(result.current.selectedReport).toEqual(
      otherReport
    )
  })

  it('does not refresh history after unmounting during generation', async () => {
    let resolveGeneration
    let pendingGeneration

    generateIncidentAnalysis.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveGeneration = resolve
      })
    )

    const { result, unmount } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()

    act(() => {
      pendingGeneration =
        result.current.runAnalysis()
    })

    unmount()

    await act(async () => {
      resolveGeneration({
        message: 'Completed',
      })

      await pendingGeneration
    })

    expect(getIncidentAnalyses).toHaveBeenCalledTimes(1)

    expect(
      generateIncidentAnalysis
    ).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// FEEDBACK MESSAGE MANAGEMENT
// ==========================================

describe('useAIAnalysis feedback messages', () => {

  it('clears the generation success message', async () => {
    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()
    await runAnalysis(result)

    expect(result.current.successMessage).not.toBeNull()

    act(() => {
      result.current.clearMessages()
    })

    expect(result.current.successMessage).toBeNull()
    expect(result.current.generationError).toBeNull()
  })

  it('clears the generation error message', async () => {
    generateIncidentAnalysis.mockRejectedValueOnce(
      new Error('Generation failed')
    )

    const { result } = renderHook(
      () => useAIAnalysis(INCIDENT_ID)
    )

    await loadHistory()
    await runAnalysis(result)

    expect(result.current.generationError).not.toBeNull()

    act(() => {
      result.current.clearMessages()
    })

    expect(result.current.generationError).toBeNull()
    expect(result.current.successMessage).toBeNull()
  })

})