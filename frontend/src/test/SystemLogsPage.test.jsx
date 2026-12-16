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

import SystemLogs from '../pages/SystemLogs'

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
    message: 'Application started successfully',
  },
  {
    timestamp: '2026-12-16 12:00:03',
    level: 'INFO',
    message: 'HTTP 200 - 15 ms',
  },
  {
    timestamp: '2026-12-16 12:00:04',
    level: 'WARNING',
    message: 'High memory utilization',
  },
  {
    timestamp: '2026-12-16 12:00:05',
    level: 'ERROR',
    message: 'Application connection failed',
  },
  {
    timestamp: '2026-12-16 12:00:06',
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

function renderPage() {
  return render(<SystemLogs />)
}

async function renderLoadedPage() {
  renderPage()

  await screen.findByText(
    'Log monitoring active'
  )
}

function getCard(title) {
  return screen.getByText(title, {
    exact: true,
  }).parentElement.parentElement
}

function searchLogs(value) {
  fireEvent.change(
    screen.getByRole('searchbox', {
      name: 'Search logs',
    }),
    {
      target: { value },
    }
  )
}

function selectSeverity(value) {
  fireEvent.change(
    screen.getByLabelText('Log severity'),
    {
      target: { value },
    }
  )
}

function refreshLogs() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Refresh Logs',
    })
  )
}

beforeEach(() => {
  vi.resetAllMocks()

  getLogs.mockResolvedValue(
    createResponse()
  )
})

// ==========================================
// PAGE RENDERING TESTS (5)
// ==========================================

describe('System Logs page rendering', () => {
  it('renders the System Logs heading', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'System Logs',
        exact: true,
      })
    ).toBeInTheDocument()
  })

  it('displays the initial loading state', () => {
    renderPage()

    expect(
      screen.getByText(
        'Retrieving system logs...'
      )
    ).toBeInTheDocument()
  })

  it('displays recent log monitoring information', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'Recent Application Logs',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /latest 200 log entries/
      )
    ).toBeInTheDocument()
  })

  it('displays active monitoring after loading', async () => {
    await renderLoadedPage()

    expect(
      screen.getByText(
        'Log monitoring active'
      )
    ).toBeInTheDocument()
  })

  it('renders all six statistics cards', async () => {
    await renderLoadedPage()

    const titles = [
      'Total Logs',
      'INFO Logs',
      'WARNING Logs',
      'ERROR Logs',
      'CRITICAL Logs',
      'Issue Logs',
    ]

    titles.forEach((title) => {
      expect(
        screen.getByText(title, {
          exact: true,
        })
      ).toBeInTheDocument()
    })
  })
})

// ==========================================
// STATISTICS TESTS (5)
// ==========================================

describe('System Logs statistics', () => {
  it('displays the total loaded log count', async () => {
    await renderLoadedPage()

    expect(
      within(getCard('Total Logs'))
        .getByText('6')
    ).toBeInTheDocument()
  })

  it('displays the INFO log count', async () => {
    await renderLoadedPage()

    expect(
      within(getCard('INFO Logs'))
        .getByText('2')
    ).toBeInTheDocument()
  })

  it('displays the combined issue count', async () => {
    await renderLoadedPage()

    expect(
      within(getCard('Issue Logs'))
        .getByText('3')
    ).toBeInTheDocument()
  })

  it('displays the severity distribution', async () => {
    await renderLoadedPage()

    expect(
      screen.getByRole('heading', {
        name: 'Log Severity Distribution',
      })
    ).toBeInTheDocument()

    expect(
      screen.getAllByRole('progressbar')
    ).toHaveLength(5)
  })

  it('calculates the INFO severity percentage', async () => {
    await renderLoadedPage()

    expect(
      screen.getByText('2 (33.3%)')
    ).toBeInTheDocument()
  })
})

// ==========================================
// SEARCH TESTS (5)
// ==========================================

describe('System Logs search', () => {
  it('searches log messages', async () => {
    await renderLoadedPage()

    searchLogs('HTTP 200')

    expect(
      screen.getByText('HTTP 200 - 15 ms')
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('supports case-insensitive search', async () => {
    await renderLoadedPage()

    searchLogs('hIgH MeMoRy')

    expect(
      screen.getByText(
        'High memory utilization'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('searches log timestamps', async () => {
    await renderLoadedPage()

    searchLogs('12:00:05')

    expect(
      screen.getByText(
        'Application connection failed'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('searches log severity', async () => {
    await renderLoadedPage()

    searchLogs('CRITICAL')

    expect(
      screen.getByText(
        'Service unavailable'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('displays an empty state for unmatched searches', async () => {
    await renderLoadedPage()

    searchLogs('xyz123notfound')

    expect(
      screen.getByRole('heading', {
        name: 'No matching logs',
      })
    ).toBeInTheDocument()
  })
})

// ==========================================
// FILTER TESTS (5)
// ==========================================

describe('System Logs severity filtering', () => {
  it('filters INFO logs', async () => {
    await renderLoadedPage()

    selectSeverity('INFO')

    expect(
      screen.getByText(
        'Showing 2 of 6 loaded logs'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        'Service unavailable'
      )
    ).not.toBeInTheDocument()
  })

  it('filters WARNING logs', async () => {
    await renderLoadedPage()

    selectSeverity('WARNING')

    expect(
      screen.getByText(
        'High memory utilization'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('filters CRITICAL logs', async () => {
    await renderLoadedPage()

    selectSeverity('CRITICAL')

    expect(
      screen.getByText(
        'Service unavailable'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()
  })

  it('combines search and severity filters', async () => {
    await renderLoadedPage()

    selectSeverity('INFO')
    searchLogs('HTTP 200')

    expect(
      screen.getByText(
        'Showing 1 of 6 loaded logs'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        'Application started successfully'
      )
    ).not.toBeInTheDocument()
  })

  it('resets all active filters', async () => {
    await renderLoadedPage()

    selectSeverity('ERROR')
    searchLogs('connection')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    )

    expect(
      screen.getByText(
        'Showing 6 of 6 loaded logs'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Log severity')
    ).toHaveValue('ALL')

    expect(
      screen.getByRole('searchbox')
    ).toHaveValue('')
  })
})

// ==========================================
// LOG TABLE TESTS (4)
// ==========================================

describe('System Logs table', () => {
  it('renders the application log table', async () => {
    await renderLoadedPage()

    const table = screen.getByRole('table')

    expect(
      within(table).getByRole(
        'columnheader',
        { name: 'Timestamp' }
      )
    ).toBeInTheDocument()

    expect(
      within(table).getByRole(
        'columnheader',
        { name: 'Severity' }
      )
    ).toBeInTheDocument()

    expect(
      within(table).getByRole(
        'columnheader',
        { name: 'Message' }
      )
    ).toBeInTheDocument()
  })

  it('renders the newest log first', async () => {
    await renderLoadedPage()

    const rows = within(
      screen.getByRole('table')
    ).getAllByRole('row')

    expect(
      within(rows[1]).getByText(
        'Service unavailable'
      )
    ).toBeInTheDocument()
  })

  it('renders all loaded log entries', async () => {
    await renderLoadedPage()

    const rows = within(
      screen.getByRole('table')
    ).getAllByRole('row')

    expect(rows).toHaveLength(7)
  })

  it('displays an empty log snapshot correctly', async () => {
    getLogs.mockResolvedValue(
      createResponse([])
    )

    await renderLoadedPage()

    expect(
      screen.getByRole('heading', {
        name: 'No logs available',
      })
    ).toBeInTheDocument()
  })
})

// ==========================================
// REFRESH TESTS (3)
// ==========================================

describe('System Logs refresh', () => {
  it('supports manual refresh', async () => {
    await renderLoadedPage()

    refreshLogs()

    await waitFor(() => {
      expect(getLogs)
        .toHaveBeenCalledTimes(2)
    })
  })

  it('updates the table after refresh', async () => {
    await renderLoadedPage()

    getLogs.mockResolvedValue(
      createResponse([
        {
          timestamp: '2026-12-16 12:01:00',
          level: 'INFO',
          message: 'New application event',
        },
      ])
    )

    refreshLogs()

    expect(
      await screen.findByText(
        'New application event'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        'Service unavailable'
      )
    ).not.toBeInTheDocument()
  })

  it('disables refresh during initial loading', () => {
    renderPage()

    expect(
      screen.getByRole('button', {
        name: 'Refresh Logs',
      })
    ).toBeDisabled()
  })
})

// ==========================================
// ERROR HANDLING TESTS (3)
// ==========================================

describe('System Logs error handling', () => {
  it('displays an initial monitoring failure', async () => {
    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    renderPage()

    const alert = await screen.findByRole(
      'alert'
    )

    expect(
      within(alert).getByText(
        'Log monitoring unavailable'
      )
    ).toBeInTheDocument()

    expect(
      within(alert).getByText(
        'Network Error'
      )
    ).toBeInTheDocument()
  })

  it('preserves previously retrieved logs after failure', async () => {
    await renderLoadedPage()

    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    refreshLogs()

    expect(
      await screen.findByRole('alert')
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /Displaying previously retrieved logs/
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Service unavailable'
      )
    ).toBeInTheDocument()

    expect(
      within(getCard('Total Logs'))
        .getByText('6')
    ).toBeInTheDocument()
  })

  it('recovers after a successful manual refresh', async () => {
    getLogs.mockRejectedValue(
      new Error('Network Error')
    )

    renderPage()

    await screen.findByRole('alert')

    getLogs.mockResolvedValue(
      createResponse()
    )

    refreshLogs()

    expect(
      await screen.findByText(
        'Log monitoring active'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('table')
    ).toBeInTheDocument()
  })
})