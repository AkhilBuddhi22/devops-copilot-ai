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
  within,
} from '@testing-library/react'

import Incidents from '../pages/Incidents'
import useIncidents from '../hooks/useIncidents'


// ==========================================
// MOCK HOOK AND AI INVESTIGATION PANEL
// ==========================================

vi.mock('../hooks/useIncidents', () => ({
  default: vi.fn(),
}))

vi.mock('../components/AIInvestigationPanel', () => ({
  default: ({ incidentId }) => (
    <section data-testid="ai-investigation-panel">
      AI investigation for {incidentId}
    </section>
  ),
}))


// ==========================================
// MOCK INCIDENT DATA
// ==========================================

const timestamp = '2026-12-15T13:00:00+05:30'

const cpuIncident = {
  incident_id: 'INC-CPU-001',
  incident_key: 'cpu',
  title: 'High CPU Usage',
  affected_resource: 'CPU',
  category: 'SYSTEM',
  severity: 'CRITICAL',
  status: 'OPEN',
  current_value: 95,
  threshold: 90,
  occurrences: 5,
  message: 'Processor utilization exceeded threshold.',
  created_at: timestamp,
  updated_at: timestamp,
  resolved_at: null,
}

const memoryIncident = {
  ...cpuIncident,
  incident_id: 'INC-MEM-002',
  incident_key: 'memory',
  title: 'High Memory Usage',
  affected_resource: 'Memory',
  severity: 'WARNING',
  current_value: 82,
  threshold: 75,
  occurrences: 3,
  message: 'Memory pressure detected.',
}

const diskIncident = {
  ...cpuIncident,
  incident_id: 'INC-DISK-003',
  incident_key: 'disk',
  title: 'High Disk Usage',
  affected_resource: 'Disk',
  severity: 'WARNING',
  status: 'RESOLVED',
  current_value: 70,
  threshold: 80,
  occurrences: 2,
  message: 'Storage utilization returned to normal.',
  resolved_at: timestamp,
}

const incidents = [
  cpuIncident,
  memoryIncident,
  diskIncident,
]

const summary = {
  total_incidents: 3,
  open_incidents: 2,
  resolved_incidents: 1,
  critical_incidents: 1,
  warning_incidents: 1,
}

let hookState


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  hookState = {
    incidents,
    summary,
    loading: false,
    detecting: false,
    error: null,
    detectionError: null,
    successMessage: null,
    lastUpdated: new Date(timestamp),
    fetchIncidents: vi.fn().mockResolvedValue(true),
    runDetection: vi.fn().mockResolvedValue(undefined),
    clearMessages: vi.fn(),
  }

  useIncidents.mockReset()
  useIncidents.mockReturnValue(hookState)
})


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function renderPage(overrides = {}) {
  useIncidents.mockReturnValue({
    ...hookState,
    ...overrides,
  })

  return render(<Incidents />)
}

function searchIncidents(value) {
  fireEvent.change(
    screen.getByRole('searchbox', {
      name: 'Search Incidents',
    }),
    {
      target: { value },
    }
  )
}

function changeFilter(label, value) {
  fireEvent.change(
    screen.getByLabelText(label),
    {
      target: { value },
    }
  )
}

function expectVisibleIncidents(expected) {
  const buttons = screen.queryAllByRole('button', {
    name: 'View Details',
  })

  expect(buttons).toHaveLength(expected.length)

  expected.forEach((incident) => {
    expect(
      screen.getByRole('row', {
        name: new RegExp(incident.title, 'i'),
      })
    ).toBeInTheDocument()
  })
}

function openIncident(incident) {
  const row = screen.getByRole('row', {
    name: new RegExp(incident.title, 'i'),
  })

  fireEvent.click(
    within(row).getByRole('button', {
      name: 'View Details',
    })
  )
}


// ==========================================
// PAGE RENDERING — 3 TESTS
// ==========================================

describe('Incidents page rendering', () => {

  it('renders the incident management page', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'Incident Management',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Incident Records',
      })
    ).toBeInTheDocument()
  })

  it('renders all incident records initially', () => {
    renderPage()

    expectVisibleIncidents(incidents)

    expect(
      screen.getByText(
        'Incident monitoring active'
      )
    ).toBeInTheDocument()
  })

  it('displays an empty state when no incidents exist', () => {
    renderPage({
      incidents: [],
      summary: {
        total_incidents: 0,
        open_incidents: 0,
        resolved_incidents: 0,
        critical_incidents: 0,
        warning_incidents: 0,
      },
    })

    expect(
      screen.getByText('No incidents found')
    ).toBeInTheDocument()

    expectVisibleIncidents([])
  })

})


// ==========================================
// SEARCH FUNCTIONALITY — 4 TESTS
// ==========================================

describe('Incidents page search', () => {

  it('searches incidents by title', () => {
    renderPage()

    searchIncidents('High CPU Usage')

    expectVisibleIncidents([cpuIncident])
  })

  it('supports case-insensitive search and whitespace', () => {
    renderPage()

    searchIncidents('  hIgH MeMoRy  ')

    expectVisibleIncidents([memoryIncident])
  })

  it('searches incidents by incident ID', () => {
    renderPage()

    searchIncidents('INC-DISK-003')

    expectVisibleIncidents([diskIncident])
  })

  it('searches incident descriptions and handles no matches', () => {
    renderPage()

    searchIncidents('Processor utilization')

    expectVisibleIncidents([cpuIncident])

    searchIncidents('nonexistent incident')

    expectVisibleIncidents([])

    expect(
      screen.getByText('No incidents found')
    ).toBeInTheDocument()
  })

})


// ==========================================
// SEVERITY FILTERING — 2 TESTS
// ==========================================

describe('Incidents page severity filtering', () => {

  it('filters critical incidents', () => {
    renderPage()

    changeFilter('Severity', 'CRITICAL')

    expectVisibleIncidents([cpuIncident])
  })

  it('filters warning incidents', () => {
    renderPage()

    changeFilter('Severity', 'WARNING')

    expectVisibleIncidents([
      memoryIncident,
      diskIncident,
    ])
  })

})


// ==========================================
// STATUS FILTERING — 2 TESTS
// ==========================================

describe('Incidents page status filtering', () => {

  it('filters open incidents', () => {
    renderPage()

    changeFilter('Status', 'OPEN')

    expectVisibleIncidents([
      cpuIncident,
      memoryIncident,
    ])
  })

  it('filters resolved incidents', () => {
    renderPage()

    changeFilter('Status', 'RESOLVED')

    expectVisibleIncidents([diskIncident])
  })

})


// ==========================================
// RESOURCE FILTERING — 2 TESTS
// ==========================================

describe('Incidents page resource filtering', () => {

  it('generates sorted unique resource options', () => {
    renderPage({
      incidents: [
        ...incidents,
        {
          ...cpuIncident,
          incident_id: 'INC-CPU-004',
        },
      ],
    })

    const resourceSelect =
      screen.getByLabelText('Affected Resource')

    const options =
      within(resourceSelect)
        .getAllByRole('option')
        .map((option) => option.value)

    expect(options).toEqual([
      'ALL',
      'CPU',
      'Disk',
      'Memory',
    ])
  })

  it('filters incidents by affected resource', () => {
    renderPage()

    changeFilter('Affected Resource', 'Memory')

    expectVisibleIncidents([memoryIncident])
  })

})


// ==========================================
// COMBINED FILTERING — 2 TESTS
// ==========================================

describe('Incidents page combined filtering', () => {

  it('combines severity and status filters', () => {
    renderPage()

    changeFilter('Severity', 'WARNING')
    changeFilter('Status', 'OPEN')

    expectVisibleIncidents([memoryIncident])
  })

  it('combines search and all three filters', () => {
    renderPage()

    searchIncidents('usage')
    changeFilter('Severity', 'WARNING')
    changeFilter('Status', 'RESOLVED')
    changeFilter('Affected Resource', 'Disk')

    expectVisibleIncidents([diskIncident])

    changeFilter('Status', 'OPEN')

    expectVisibleIncidents([])
  })

})


// ==========================================
// RESET FILTERS — 1 TEST
// ==========================================

describe('Incidents page filter reset', () => {

  it('resets all filters and restores all incidents', () => {
    renderPage()

    searchIncidents('memory')
    changeFilter('Severity', 'WARNING')
    changeFilter('Status', 'OPEN')
    changeFilter('Affected Resource', 'Memory')

    expectVisibleIncidents([memoryIncident])

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    )

    expect(
      screen.getByRole('searchbox')
    ).toHaveValue('')

    expect(
      screen.getByLabelText('Severity')
    ).toHaveValue('ALL')

    expect(
      screen.getByLabelText('Status')
    ).toHaveValue('ALL')

    expect(
      screen.getByLabelText('Affected Resource')
    ).toHaveValue('ALL')

    expectVisibleIncidents(incidents)
  })

})


// ==========================================
// INCIDENT SELECTION — 3 TESTS
// ==========================================

describe('Incidents page investigation', () => {

  it('opens incident details and AI investigation', () => {
    renderPage()

    expect(
      screen.queryByTestId('ai-investigation-panel')
    ).not.toBeInTheDocument()

    openIncident(cpuIncident)

    expect(
      screen.getByText('Incident Timeline')
    ).toBeInTheDocument()

    expect(
      screen.getByTestId('ai-investigation-panel')
    ).toHaveTextContent(cpuIncident.incident_id)

    expect(
      screen.getAllByRole('button', {
        name: 'Close incident details',
      })
    ).toHaveLength(1)
  })

  it('switches investigation to another incident', () => {
    renderPage()

    openIncident(cpuIncident)

    expect(
      screen.getByTestId('ai-investigation-panel')
    ).toHaveTextContent(cpuIncident.incident_id)

    openIncident(memoryIncident)

    expect(
      screen.getByTestId('ai-investigation-panel')
    ).toHaveTextContent(memoryIncident.incident_id)

    expect(
      screen.getByTestId('ai-investigation-panel')
    ).not.toHaveTextContent(cpuIncident.incident_id)
  })

  it('closes incident details and AI investigation', () => {
    renderPage()

    openIncident(cpuIncident)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Close incident details',
      })
    )

    expect(
      screen.queryByTestId('ai-investigation-panel')
    ).not.toBeInTheDocument()

    expect(
      screen.queryByText('Incident Timeline')
    ).not.toBeInTheDocument()

    expectVisibleIncidents(incidents)
  })

})


// ==========================================
// REFRESH AND DETECTION — 2 TESTS
// ==========================================

describe('Incidents page actions', () => {

  it('calls the manual refresh handler', () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh',
        exact: true,
      })
    )

    expect(
      hookState.fetchIncidents
    ).toHaveBeenCalledTimes(1)
  })

  it('calls the incident detection handler', () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Run Incident Detection',
      })
    )

    expect(
      hookState.runDetection
    ).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// LOADING AND DETECTION STATES — 3 TESTS
// ==========================================

describe('Incidents page loading states', () => {

  it('displays loading information and disables actions', () => {
    renderPage({
      loading: true,
      lastUpdated: null,
    })

    expect(
      screen.getByText(
        'Connecting to incident service...'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText('Loading incident records...')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Refresh',
        exact: true,
      })
    ).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: 'Run Incident Detection',
      })
    ).toBeDisabled()
  })

  it('disables refresh and detection during incident detection', () => {
    renderPage({
      detecting: true,
    })

    const detectionButton = screen.getByRole(
      'button',
      {
        name: 'Detecting Incidents...',
      }
    )

    const refreshButton = screen.getByRole(
      'button',
      {
        name: 'Refresh',
        exact: true,
      }
    )

    expect(detectionButton).toBeDisabled()
    expect(refreshButton).toBeDisabled()

    fireEvent.click(detectionButton)
    fireEvent.click(refreshButton)

    expect(
      hookState.runDetection
    ).not.toHaveBeenCalled()

    expect(
      hookState.fetchIncidents
    ).not.toHaveBeenCalled()
  })

  it('displays the last update and refresh interval', () => {
    renderPage()

    expect(
      screen.getByText(/Last updated:/i)
    ).toBeInTheDocument()

    expect(
      screen.getByText(/Auto-refresh: 10s/i)
    ).toBeInTheDocument()
  })

})


// ==========================================
// ERROR AND SUCCESS FEEDBACK — 4 TESTS
// ==========================================

describe('Incidents page feedback', () => {

  it('displays data retrieval errors and stale data warnings', () => {
    renderPage({
      error: 'Backend unavailable',
    })

    expect(
      screen.getByText('Incident data unavailable')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent('Backend unavailable')

    expect(
      screen.getByText(
        'Previously loaded records may be outdated.'
      )
    ).toBeInTheDocument()

    expectVisibleIncidents(incidents)
  })

  it('displays incident detection errors', () => {
    renderPage({
      detectionError: 'Incident detection failed',
    })

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(
      'Incident detection failed'
    )
  })

  it('dismisses detection errors', () => {
    renderPage({
      detectionError: 'Incident detection failed',
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Dismiss error',
      })
    )

    expect(
      hookState.clearMessages
    ).toHaveBeenCalledTimes(1)
  })

  it('displays and dismisses detection success feedback', () => {
    renderPage({
      successMessage:
        'Incident detection completed successfully.',
    })

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'Incident detection completed successfully.'
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Dismiss message',
      })
    )

    expect(
      hookState.clearMessages
    ).toHaveBeenCalledTimes(1)
  })

})