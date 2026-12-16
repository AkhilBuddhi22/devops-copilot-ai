import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react'

import { MemoryRouter } from 'react-router-dom'

import AIAnalysis from '../pages/AIAnalysis'

import {
  getAllAnalyses,
  getAnalysisStatistics,
} from '../services/api'

// ==========================================
// MOCK BACKEND APIs
// ==========================================

vi.mock('../services/api', () => ({
  getAllAnalyses: vi.fn(),
  getAnalysisStatistics: vi.fn(),
}))

// ==========================================
// TEST DATA
// ==========================================

const memoryReport = {
  analysis_id: 'ANA-001',
  incident_id: 'INC-MEMORY-001',
  model: 'gemini-flash',
  generated_at: '2026-12-16T10:00:00Z',
  analysis_type: 'EVIDENCE_BASED',
  priority: 'MEDIUM',
  evidence_coverage: 'HIGH',

  evidence_quality: {
    available_sources: ['system_metrics'],
    evidence_coverage: 'HIGH',
    missing_evidence: [],
    limitations: [],
  },

  analysis: {
    summary: 'High memory utilization detected.',
    priority: 'MEDIUM',
    observed_facts: ['Memory usage exceeded threshold.'],
    potential_root_causes: ['High application memory usage.'],
    impact_assessment: 'Potential performance degradation.',
    troubleshooting_steps: ['Inspect running processes.'],
    preventive_recommendations: ['Monitor memory trends.'],
    missing_evidence: [],
  },
}

const cpuReport = {
  ...memoryReport,

  analysis_id: 'ANA-002',
  incident_id: 'INC-CPU-002',
  model: 'gemini-pro',
  generated_at: '2026-12-16T09:00:00Z',
  priority: 'HIGH',
  evidence_coverage: 'MEDIUM',

  analysis: {
    ...memoryReport.analysis,
    summary: 'Critical CPU utilization detected.',
    priority: 'HIGH',
    observed_facts: ['CPU usage exceeded threshold.'],
  },
}

const reports = [
  memoryReport,
  cpuReport,
]

const statistics = {
  total_analyses: 2,
  analyzed_incidents: 2,
  low_priority: 0,
  medium_priority: 1,
  high_priority: 1,
  critical_priority: 0,
}

// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  vi.resetAllMocks()

  getAllAnalyses.mockResolvedValue({
    total_analyses: 2,
    limit: 100,
    analyses: reports,
  })

  getAnalysisStatistics.mockResolvedValue(
    statistics
  )
})

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function renderPage() {
  return render(
    <MemoryRouter>
      <AIAnalysis />
    </MemoryRouter>
  )
}

async function waitForData() {
  await screen.findByText(
    'Saved investigation data loaded successfully.'
  )
}

function searchReports(value) {
  fireEvent.change(
    screen.getByRole('searchbox'),
    {
      target: { value },
    }
  )
}

function filterPriority(value) {
  fireEvent.change(
    screen.getByLabelText('Priority', {
      exact: true,
    }),
    {
      target: { value },
    }
  )
}

// ==========================================
// PAGE RENDERING
// ==========================================

describe('AI Analysis page rendering', () => {

  it('renders the investigation center heading', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'AI Investigation Center',
      })
    ).toBeInTheDocument()

    await waitForData()
  })

  it('displays an initial loading state', async () => {
    renderPage()

    expect(
      screen.getByText(
        'Retrieving saved investigations...'
      )
    ).toBeInTheDocument()

    await waitForData()
  })

  it('retrieves saved reports with a limit of 100', async () => {
    renderPage()

    await waitForData()

    expect(
      getAllAnalyses
    ).toHaveBeenCalledWith(100)

    expect(
      getAnalysisStatistics
    ).toHaveBeenCalledTimes(1)
  })

  it('renders investigation overview statistics', async () => {
    renderPage()

    await waitForData()

    expect(
      screen.getByText('Total AI Analyses')
        .parentElement
    ).toHaveTextContent('2')

    expect(
      screen.getByText('Analyzed Incidents')
        .parentElement
    ).toHaveTextContent('2')
  })

  it('renders all four priority statistics', async () => {
    renderPage()

    await waitForData()

    expect(
      screen.getByText('Low Priority')
        .parentElement
    ).toHaveTextContent('0')

    expect(
      screen.getByText('Medium Priority')
        .parentElement
    ).toHaveTextContent('1')

    expect(
      screen.getByText('High Priority')
        .parentElement
    ).toHaveTextContent('1')

    expect(
      screen.getByText('Critical Priority')
        .parentElement
    ).toHaveTextContent('0')
  })

  it('displays saved investigation records', async () => {
    renderPage()

    await waitForData()

    expect(
      screen.getByText('ANA-001', {
        exact: true,
      })
    ).toBeInTheDocument()

    expect(
      screen.getByText('ANA-002', {
        exact: true,
      })
    ).toBeInTheDocument()
  })

  it('provides navigation to the incidents page', async () => {
    renderPage()

    expect(
      screen.getByRole('link', {
        name: 'Incidents page',
      })
    ).toHaveAttribute('href', '/incidents')

    await waitForData()
  })

})

// ==========================================
// SEARCH AND FILTERING
// ==========================================

describe('AI Analysis search and filters', () => {

  it('searches by analysis ID', async () => {
    renderPage()

    await waitForData()

    searchReports('ANA-001')

    expect(
      screen.getByText(
        'Showing 1 of 2 loaded investigations'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByText('ANA-002', {
        exact: true,
      })
    ).not.toBeInTheDocument()
  })

  it('searches by incident ID', async () => {
    renderPage()

    await waitForData()

    searchReports('INC-CPU-002')

    expect(
      screen.getByText('ANA-002', {
        exact: true,
      })
    ).toBeInTheDocument()

    expect(
      screen.queryByText('ANA-001', {
        exact: true,
      })
    ).not.toBeInTheDocument()
  })

  it('searches by model name', async () => {
    renderPage()

    await waitForData()

    searchReports('gemini-pro')

    expect(
      screen.getByText(
        'Showing 1 of 2 loaded investigations'
      )
    ).toBeInTheDocument()
  })

  it('searches investigation summaries', async () => {
    renderPage()

    await waitForData()

    searchReports('critical cpu')

    expect(
      screen.getByText('ANA-002', {
        exact: true,
      })
    ).toBeInTheDocument()
  })

  it('supports case insensitive search', async () => {
    renderPage()

    await waitForData()

    searchReports('GEMINI-PRO')

    expect(
      screen.getByText(
        'Showing 1 of 2 loaded investigations'
      )
    ).toBeInTheDocument()
  })

  it('ignores surrounding search whitespace', async () => {
    renderPage()

    await waitForData()

    searchReports('  ANA-002  ')

    expect(
      screen.getByText(
        'Showing 1 of 2 loaded investigations'
      )
    ).toBeInTheDocument()
  })

  it('filters reports by priority', async () => {
    renderPage()

    await waitForData()

    filterPriority('HIGH')

    expect(
      screen.getByText('ANA-002', {
        exact: true,
      })
    ).toBeInTheDocument()

    expect(
      screen.queryByText('ANA-001', {
        exact: true,
      })
    ).not.toBeInTheDocument()
  })

  it('combines search and priority filters', async () => {
    renderPage()

    await waitForData()

    searchReports('memory')
    filterPriority('HIGH')

    expect(
      screen.getByText(
        'No matching investigations'
      )
    ).toBeInTheDocument()
  })

  it('displays an empty search result', async () => {
    renderPage()

    await waitForData()

    searchReports('nonexistent-report')

    expect(
      screen.getByText(
        'No matching investigations'
      )
    ).toBeInTheDocument()
  })

  it('resets active filters', async () => {
    renderPage()

    await waitForData()

    searchReports('memory')
    filterPriority('HIGH')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    )

    expect(
      screen.getByRole('searchbox')
    ).toHaveValue('')

    expect(
      screen.getByLabelText('Priority', {
        exact: true,
      })
    ).toHaveValue('ALL')

    expect(
      screen.getByText(
        'Showing 2 of 2 loaded investigations'
      )
    ).toBeInTheDocument()
  })

  it('clears filters from the empty results state', async () => {
    renderPage()

    await waitForData()

    searchReports('invalid-search')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Clear Filters',
      })
    )

    expect(
      screen.getByText(
        'Showing 2 of 2 loaded investigations'
      )
    ).toBeInTheDocument()
  })

})

// ==========================================
// REPORT SELECTION
// ==========================================

describe('AI Analysis report selection', () => {

  it('automatically displays the first report', async () => {
    renderPage()

    await waitForData()

    expect(
      screen.getByText(
        'Incident ID: INC-MEMORY-001'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Executive Summary',
      })
    ).toBeInTheDocument()
  })

  it('displays another report when selected', async () => {
    renderPage()

    await waitForData()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'View Report',
        exact: true,
      })
    )

    expect(
      screen.getByText(
        'Incident ID: INC-CPU-002'
      )
    ).toBeInTheDocument()
  })

  it('hides selected reports excluded by filters', async () => {
    renderPage()

    await waitForData()

    filterPriority('HIGH')

    expect(
      screen.queryByRole('heading', {
        name: 'Selected Investigation',
      })
    ).not.toBeInTheDocument()
  })

  it('restores the selected report after resetting filters', async () => {
    renderPage()

    await waitForData()

    filterPriority('HIGH')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    )

    expect(
      screen.getByText(
        'Incident ID: INC-MEMORY-001'
      )
    ).toBeInTheDocument()
  })

})

// ==========================================
// REFRESH FUNCTIONALITY
// ==========================================

describe('AI Analysis refresh functionality', () => {

  it('refreshes saved investigations', async () => {
    renderPage()

    await waitForData()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh Investigations',
      })
    )

    await waitFor(() => {
      expect(
        getAllAnalyses
      ).toHaveBeenCalledTimes(2)

      expect(
        getAnalysisStatistics
      ).toHaveBeenCalledTimes(2)
    })

    await waitForData()
  })

  it('preserves the selected report after refresh', async () => {
    renderPage()

    await waitForData()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'View Report',
        exact: true,
      })
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh Investigations',
      })
    )

    await waitForData()

    expect(
      screen.getByText(
        'Incident ID: INC-CPU-002'
      )
    ).toBeInTheDocument()
  })

  it('refreshes from the history component', async () => {
    renderPage()

    await waitForData()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh History',
      })
    )

    await waitFor(() => {
      expect(
        getAllAnalyses
      ).toHaveBeenCalledTimes(2)
    })

    await waitForData()
  })

})

// ==========================================
// ERROR AND EMPTY STATES
// ==========================================

describe('AI Analysis error handling', () => {

  it('displays backend request failures', async () => {
    getAllAnalyses.mockRejectedValue(
      new Error('Backend unavailable')
    )

    renderPage()

    expect(
      await screen.findByText(
        'Investigation data unavailable'
      )
    ).toBeInTheDocument()
  })

  it('handles invalid analysis history responses', async () => {
    getAllAnalyses.mockResolvedValue({
      analyses: null,
    })

    renderPage()

    expect(
      await screen.findByText(
        'Investigation data unavailable'
      )
    ).toBeInTheDocument()

    expect(
      screen.getAllByText(
        'Invalid analysis history response'
      ).length
    ).toBeGreaterThan(0)
  })

  it('handles invalid statistics responses', async () => {
    getAnalysisStatistics.mockResolvedValue(null)

    renderPage()

    expect(
      await screen.findByText(
        'Investigation data unavailable'
      )
    ).toBeInTheDocument()
  })

  it('preserves previous data when refresh fails', async () => {
    renderPage()

    await waitForData()

    getAllAnalyses.mockRejectedValueOnce(
      new Error('Network failure')
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh Investigations',
      })
    )

    expect(
      await screen.findByText(
        'Displaying previously loaded data.'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText('ANA-001', {
        exact: true,
      })
    ).toBeInTheDocument()
  })

  it('displays an empty investigation history', async () => {
    getAllAnalyses.mockResolvedValue({
      analyses: [],
      total_analyses: 0,
      limit: 100,
    })

    getAnalysisStatistics.mockResolvedValue({
      total_analyses: 0,
      analyzed_incidents: 0,
      low_priority: 0,
      medium_priority: 0,
      high_priority: 0,
      critical_priority: 0,
    })

    renderPage()

    await waitForData()

    expect(
      screen.getByText(
        'No AI analyses available'
      )
    ).toBeInTheDocument()
  })

  it('displays the report retrieval limit notice', async () => {
    getAnalysisStatistics.mockResolvedValue({
      ...statistics,
      total_analyses: 150,
    })

    renderPage()

    await waitForData()

    expect(
      screen.getByText(
        /Search and filters apply to the latest 100/
      )
    ).toBeInTheDocument()
  })

})