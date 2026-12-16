import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import axios from 'axios'

// ==========================================
// MOCK AXIOS CLIENT
// ==========================================

const mockApi = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockApi),
  },
}))

import api, {
  getHealth,
  getMetrics,
  collectMetrics,
  getMetricsHistory,
  getApplicationHealth,
  getLogs,
  getIncidents,
  getIncidentSummary,
  getIncidentDetails,
  detectIncidents,
  generateIncidentAnalysis,
  getIncidentAnalyses,
  getLatestIncidentAnalysis,
  getAllAnalyses,
  getAnalysisStatistics,
  getAnalysisDetails,
  getDatabaseStatistics,
  getSettings,
} from '../services/api'


// ==========================================
// MOCK RESPONSE
// ==========================================

const mockData = {
  status: 'success',
  message: 'Test response',
}

beforeEach(() => {
  mockApi.get.mockReset()
  mockApi.post.mockReset()

  mockApi.get.mockResolvedValue({
    data: mockData,
  })

  mockApi.post.mockResolvedValue({
    data: mockData,
  })
})


// ==========================================
// AXIOS CONFIGURATION
// ==========================================

describe('Axios configuration', () => {

  it('creates the API client with the correct configuration', async () => {
    vi.resetModules()

    axios.create.mockImplementation(() => mockApi)

    await import('../services/api')

    expect(axios.create).toHaveBeenCalledWith({
      baseURL:
        import.meta.env.VITE_API_BASE_URL ||
        'http://127.0.0.1:8000',
      timeout: 10000,
    })
  })

  it('exports the configured API client', () => {
    expect(api).toBe(mockApi)
  })

})


// ==========================================
// HEALTH API
// ==========================================

describe('Health API', () => {

  it('retrieves backend health', async () => {
    const result = await getHealth()

    expect(mockApi.get).toHaveBeenCalledWith('/health')
    expect(result).toEqual(mockData)
  })

})


// ==========================================
// SYSTEM MONITORING APIs
// ==========================================

describe('System monitoring APIs', () => {

  it('retrieves current system metrics', async () => {
    const result = await getMetrics()

    expect(mockApi.get).toHaveBeenCalledWith('/metrics')
    expect(result).toEqual(mockData)
  })

  it('collects system metrics using POST', async () => {
    const result = await collectMetrics()

    expect(mockApi.post).toHaveBeenCalledWith(
      '/metrics/collect'
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves metrics history with default limit', async () => {
    const result = await getMetricsHistory()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/metrics/history',
      { params: { limit: 100 } }
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves metrics history with custom limit', async () => {
    const result = await getMetricsHistory(500)

    expect(mockApi.get).toHaveBeenCalledWith(
      '/metrics/history',
      { params: { limit: 500 } }
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// APPLICATION HEALTH API
// ==========================================

describe('Application health API', () => {

  it('retrieves application health information', async () => {
    const result = await getApplicationHealth()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/applications/health'
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// SYSTEM LOGS API
// ==========================================

describe('System logs API', () => {

  it('retrieves logs with default limit', async () => {
    const result = await getLogs()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/logs',
      { params: { limit: 50 } }
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves logs with custom limit', async () => {
    const result = await getLogs(150)

    expect(mockApi.get).toHaveBeenCalledWith(
      '/logs',
      { params: { limit: 150 } }
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// INCIDENT MANAGEMENT APIs
// ==========================================

describe('Incident management APIs', () => {

  it('retrieves incident records', async () => {
    const result = await getIncidents()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents'
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves incident summary', async () => {
    const result = await getIncidentSummary()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/summary'
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves a specific incident', async () => {
    const result = await getIncidentDetails(
      'INC-TEST-001'
    )

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/INC-TEST-001'
    )

    expect(result).toEqual(mockData)
  })

  it('encodes special characters in incident IDs', async () => {
    await getIncidentDetails('INC/TEST 001')

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/INC%2FTEST%20001'
    )
  })

  it('detects incidents using POST and extended timeout', async () => {
    const result = await detectIncidents()

    expect(mockApi.post).toHaveBeenCalledWith(
      '/incidents/detect',
      null,
      { timeout: 20000 }
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// AI ANALYSIS APIs
// ==========================================

describe('AI analysis APIs', () => {

  it('generates incident analysis with extended timeout', async () => {
    const result = await generateIncidentAnalysis(
      'INC-TEST-001'
    )

    expect(mockApi.post).toHaveBeenCalledWith(
      '/incidents/INC-TEST-001/analyze',
      null,
      { timeout: 120000 }
    )

    expect(result).toEqual(mockData)
  })

  it('encodes incident IDs during AI analysis generation', async () => {
    await generateIncidentAnalysis('INC/TEST 001')

    expect(mockApi.post).toHaveBeenCalledWith(
      '/incidents/INC%2FTEST%20001/analyze',
      null,
      { timeout: 120000 }
    )
  })

  it('retrieves incident analyses with default limit', async () => {
    const result = await getIncidentAnalyses(
      'INC-TEST-001'
    )

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/INC-TEST-001/analyses',
      { params: { limit: 20 } }
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves incident analyses with custom limit', async () => {
    const result = await getIncidentAnalyses(
      'INC-TEST-001',
      50
    )

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/INC-TEST-001/analyses',
      { params: { limit: 50 } }
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves the latest incident analysis', async () => {
    const result = await getLatestIncidentAnalysis(
      'INC-TEST-001'
    )

    expect(mockApi.get).toHaveBeenCalledWith(
      '/incidents/INC-TEST-001/analyses/latest'
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves all analyses with default and custom limits', async () => {
    const defaultResult = await getAllAnalyses()

    expect(mockApi.get).toHaveBeenNthCalledWith(
      1,
      '/analyses',
      { params: { limit: 20 } }
    )

    const customResult = await getAllAnalyses(75)

    expect(mockApi.get).toHaveBeenNthCalledWith(
      2,
      '/analyses',
      { params: { limit: 75 } }
    )

    expect(defaultResult).toEqual(mockData)
    expect(customResult).toEqual(mockData)
  })

  it('retrieves AI analysis statistics', async () => {
    const result = await getAnalysisStatistics()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/analyses/stats'
    )

    expect(result).toEqual(mockData)
  })

  it('retrieves analysis details using encoded IDs', async () => {
    const result = await getAnalysisDetails(
      'ANA/TEST 001'
    )

    expect(mockApi.get).toHaveBeenCalledWith(
      '/analyses/ANA%2FTEST%20001'
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// DATABASE API
// ==========================================

describe('Database API', () => {

  it('retrieves database statistics', async () => {
    const result = await getDatabaseStatistics()

    expect(mockApi.get).toHaveBeenCalledWith(
      '/database/stats'
    )

    expect(result).toEqual(mockData)
  })

})


// ==========================================
// API ERROR HANDLING
// ==========================================

describe('API error handling', () => {

  it('propagates failed GET requests', async () => {
    const error = new Error('Network Error')

    mockApi.get.mockRejectedValueOnce(error)

    await expect(getHealth()).rejects.toBe(error)
  })

  it('propagates failed AI analysis requests', async () => {
    const error = new Error('AI service unavailable')

    mockApi.post.mockRejectedValueOnce(error)

    await expect(
      generateIncidentAnalysis('INC-TEST-001')
    ).rejects.toBe(error)
  })

})

// ==========================================
// SETTINGS API
// ==========================================

describe('Settings API', () => {

  it('retrieves application settings using GET', async () => {
    const result = await getSettings()

    expect(mockApi.get).toHaveBeenCalledWith('/settings')
    expect(result).toEqual(mockData)
  })

  it('returns the configuration response data', async () => {
    const settings = {
      application: {
        name: 'DevOps Copilot AI',
        version: '0.6.0',
      },
      security: {
        settings_read_only: true,
        automatic_remediation: false,
      },
    }

    mockApi.get.mockResolvedValueOnce({
      data: settings,
    })

    const result = await getSettings()

    expect(result).toEqual(settings)
  })

  it('does not use POST for configuration retrieval', async () => {
    await getSettings()

    expect(mockApi.get).toHaveBeenCalledTimes(1)
    expect(mockApi.post).not.toHaveBeenCalled()
  })

  it('propagates Settings API failures', async () => {
    const error = new Error('Settings unavailable')

    mockApi.get.mockRejectedValueOnce(error)

    await expect(getSettings()).rejects.toBe(error)
  })

})