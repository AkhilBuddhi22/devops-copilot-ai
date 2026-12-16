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
  within,
} from '@testing-library/react'

import ApplicationHealth from '../pages/ApplicationHealth'

import {
  getApplicationHealth,
} from '../services/api'

// ==========================================
// MOCK BACKEND API
// ==========================================

vi.mock('../services/api', () => ({
  getApplicationHealth: vi.fn(),
}))

// ==========================================
// MOCK CHART COMPONENTS
// ==========================================

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => (
    <div data-testid="chart-container">
      {children}
    </div>
  ),

  LineChart: ({ children, data }) => (
    <div data-testid="response-time-chart">
      <span data-testid="chart-data">
        {JSON.stringify(data)}
      </span>
      {children}
    </div>
  ),

  Line: () => null,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ReferenceLine: () => null,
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
  getApplicationHealth.mockReset()

  getApplicationHealth.mockResolvedValue(
    healthyResponse
  )
})

// ==========================================
// TEST HELPERS
// ==========================================

function renderPage() {
  return render(<ApplicationHealth />)
}

async function waitForMonitoring() {
  await screen.findByText(
    'Application monitoring active'
  )
}

function getCard(title) {
  const label = screen.getByText(title, {
    exact: true,
  })

  return label.parentElement.parentElement
}

async function refreshPage() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Refresh Health',
    })
  )
}

// ==========================================
// PAGE RENDERING — 6 TESTS
// ==========================================

describe('Application Health page rendering', () => {

  it('renders the application health heading', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'Application Health',
        exact: true,
      })
    ).toBeInTheDocument()

    await waitForMonitoring()
  })

  it('displays an initial loading state', () => {
    getApplicationHealth.mockReturnValue(
      new Promise(() => {})
    )

    renderPage()

    expect(
      screen.getByText(
        'Retrieving application health...'
      )
    ).toBeInTheDocument()
  })

  it('displays session monitoring information', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'Session-Based Application Monitoring',
      })
    ).toBeInTheDocument()

    await waitForMonitoring()
  })

  it('renders the monitored application details', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      screen.getByText('DevOps Copilot AI')
    ).toBeInTheDocument()

    expect(
      screen.getByText(healthyResponse.url)
    ).toBeInTheDocument()
  })

  it('displays the monitoring interval', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      screen.getByText(
        '5 seconds after completion',
        { exact: true }
      )
    ).toBeInTheDocument()
  })

  it('renders all primary health statistics', async () => {
    renderPage()

    await waitForMonitoring()

    const titles = [
      'Service Status',
      'Response Time',
      'HTTP Status',
      'Session Availability',
      'Total Health Checks',
      'Failed Health Checks',
    ]

    titles.forEach((title) => {
      expect(
        screen.getAllByText(title, {
          exact: true,
        }).length
      ).toBeGreaterThan(0)
    })
  })

})

// ==========================================
// APPLICATION STATUS — 5 TESTS
// ==========================================

describe('Application Health service status', () => {

  it('displays a healthy application', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Service Status')
    ).toHaveTextContent('HEALTHY')

    expect(
      getCard('HTTP Status')
    ).toHaveTextContent('200')
  })

  it('displays a warning for slow responses', async () => {
    getApplicationHealth.mockResolvedValue(
      warningResponse
    )

    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Service Status')
    ).toHaveTextContent('WARNING')

    expect(
      getCard('Warning Checks')
    ).toHaveTextContent('1')
  })

  it('displays an unavailable application', async () => {
    getApplicationHealth.mockResolvedValue(
      downResponse
    )

    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Service Status')
    ).toHaveTextContent('DOWN')

    expect(
      getCard('HTTP Status')
    ).toHaveTextContent('503')
  })

  it('displays missing HTTP status for connection failures', async () => {
    getApplicationHealth.mockResolvedValue(
      connectionFailure
    )

    renderPage()

    await waitForMonitoring()

    expect(
      getCard('HTTP Status')
    ).toHaveTextContent('--')
  })

  it('displays the latest measured latency', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      screen.getAllByText('20.00 ms').length
    ).toBeGreaterThan(0)
  })

})

// ==========================================
// SESSION STATISTICS — 4 TESTS
// ==========================================

describe('Application Health statistics', () => {

  it('displays full availability for healthy checks', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Session Availability')
    ).toHaveTextContent('100.00%')
  })

  it('displays zero availability for failed checks', async () => {
    getApplicationHealth.mockResolvedValue(
      downResponse
    )

    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Session Availability')
    ).toHaveTextContent('0.00%')
  })

  it('updates availability after a failed observation', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockResolvedValueOnce(downResponse)

    renderPage()

    await waitForMonitoring()

    await refreshPage()

    await waitFor(() => {
      expect(
        getCard('Session Availability')
      ).toHaveTextContent('50.00%')
    })
  })

  it('displays the failed health check count', async () => {
    getApplicationHealth.mockResolvedValue(
      downResponse
    )

    renderPage()

    await waitForMonitoring()

    expect(
      getCard('Failed Health Checks')
    ).toHaveTextContent('1')
  })

})

// ==========================================
// REFRESH FUNCTIONALITY — 3 TESTS
// ==========================================

describe('Application Health refresh', () => {

  it('supports manual health refresh', async () => {
    renderPage()

    await waitForMonitoring()

    await refreshPage()

    await waitFor(() => {
      expect(
        getApplicationHealth
      ).toHaveBeenCalledTimes(2)
    })
  })

  it('updates the total check count after refresh', async () => {
    renderPage()

    await waitForMonitoring()

    await refreshPage()

    await waitFor(() => {
      expect(
        getCard('Total Health Checks')
      ).toHaveTextContent('2')
    })
  })

  it('disables refresh during the initial request', () => {
    getApplicationHealth.mockReturnValue(
      new Promise(() => {})
    )

    renderPage()

    expect(
      screen.getByRole('button', {
        name: 'Refresh Health',
      })
    ).toBeDisabled()
  })

})

// ==========================================
// CHART AND HISTORY — 6 TESTS
// ==========================================

describe('Application Health chart and history', () => {

  it('renders the response time trend section', async () => {
    renderPage()

    await waitForMonitoring()

    expect(
      screen.getByRole('heading', {
        name: 'Response Time Trend',
      })
    ).toBeInTheDocument()
  })

  it('provides measured latency to the chart', async () => {
    renderPage()

    await waitForMonitoring()

    const data = JSON.parse(
      screen.getByTestId('chart-data').textContent
    )

    expect(data).toHaveLength(1)

    expect(data[0].responseTime).toBe(20)
  })

  it('displays an empty chart when no latency samples exist', async () => {
    getApplicationHealth.mockResolvedValue(
      connectionFailure
    )

    renderPage()

    await waitForMonitoring()

    expect(
      screen.getByText(
        'No response time observations available.'
      )
    ).toBeInTheDocument()
  })

  it('renders the health check history table', async () => {
    renderPage()

    await waitForMonitoring()

    const table = screen.getByRole('table')

    expect(
      within(table).getByText('HEALTHY')
    ).toBeInTheDocument()

    expect(
      within(table).getByText('200')
    ).toBeInTheDocument()

    expect(
      within(table).getByText('20.00 ms')
    ).toBeInTheDocument()
  })

  it('displays the newest observation first', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockResolvedValueOnce(warningResponse)

    renderPage()

    await waitForMonitoring()

    await refreshPage()

    await waitFor(() => {
      const rows = within(
        screen.getByRole('table')
      ).getAllByRole('row')

      expect(rows).toHaveLength(3)

      expect(rows[1]).toHaveTextContent(
        'WARNING'
      )

      expect(rows[2]).toHaveTextContent(
        'HEALTHY'
      )
    })
  })

  it('displays an empty history before observations arrive', () => {
    getApplicationHealth.mockReturnValue(
      new Promise(() => {})
    )

    renderPage()

    expect(
      screen.getByText(
        'No health check history available.'
      )
    ).toBeInTheDocument()
  })

})

// ==========================================
// ERROR HANDLING — 5 TESTS
// ==========================================

describe('Application Health error handling', () => {

  it('displays a monitoring failure alert', async () => {
    getApplicationHealth.mockRejectedValue(
      new Error('Network Error')
    )

    renderPage()

    const alert = await screen.findByRole('alert')

    expect(alert).toHaveTextContent(
      'Monitoring unavailable'
    )

    expect(alert).toHaveTextContent(
      'Network Error'
    )
  })

  it('displays UNKNOWN instead of DOWN for monitoring failures', async () => {
    getApplicationHealth.mockRejectedValue(
      new Error('Backend unavailable')
    )

    renderPage()

    await screen.findByRole('alert')

    expect(
      getCard('Service Status')
    ).toHaveTextContent('UNKNOWN')

    expect(
      getCard('Failed Health Checks')
    ).toHaveTextContent('0')
  })

  it('displays monitoring errors separately', async () => {
    getApplicationHealth.mockRejectedValue(
      new Error('Network Error')
    )

    renderPage()

    await screen.findByRole('alert')

    expect(
      getCard('Monitoring Errors')
    ).toHaveTextContent('1')
  })

  it('preserves previous history after a refresh failure', async () => {
    getApplicationHealth
      .mockResolvedValueOnce(healthyResponse)
      .mockRejectedValueOnce(
        new Error('Backend stopped')
      )

    renderPage()

    await waitForMonitoring()

    await refreshPage()

    await screen.findByRole('alert')

    expect(
      within(
        screen.getByRole('table')
      ).getByText('HEALTHY')
    ).toBeInTheDocument()

    expect(
      getCard('Total Health Checks')
    ).toHaveTextContent('1')
  })

  it('recovers after a successful manual refresh', async () => {
    getApplicationHealth
      .mockRejectedValueOnce(
        new Error('Backend unavailable')
      )
      .mockResolvedValueOnce(healthyResponse)

    renderPage()

    await screen.findByRole('alert')

    await refreshPage()

    await waitForMonitoring()

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument()

    expect(
      getCard('Service Status')
    ).toHaveTextContent('HEALTHY')

    expect(
      getCard('Monitoring Errors')
    ).toHaveTextContent('1')
  })

})