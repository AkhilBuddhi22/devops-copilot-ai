import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
  cleanup,
  within,
} from '@testing-library/react'

import App from '../App'
import { getHealth } from '../services/api'


// ==========================================
// MOCK PAGE COMPONENTS
// ==========================================

vi.mock('../pages/Dashboard', () => ({
  default: () => (
    <h1>Mock Dashboard Page</h1>
  ),
}))

vi.mock('../pages/Monitoring', () => ({
  default: () => (
    <h1>Mock Monitoring Page</h1>
  ),
}))

vi.mock('../pages/Incidents', () => ({
  default: () => (
    <h1>Mock Incidents Page</h1>
  ),
}))
vi.mock('../pages/AIAnalysis', () => ({
  default: () => (
    <h1>Mock AI Analysis Page</h1>
  ),
}))
vi.mock('../pages/ApplicationHealth', () => ({
  default: () => (
    <h1>Mock Application Health Page</h1>
  ),
}))
vi.mock('../pages/SystemLogs', () => ({
  default: () => (
    <h1>Mock System Logs Page</h1>
  ),
}))


vi.mock('../pages/Settings', () => ({
  default: () => (
    <h1>Mock Settings Page</h1>
  ),
}))
// ==========================================
// MOCK BACKEND HEALTH API
// ==========================================

vi.mock('../services/api', () => ({
  getHealth: vi.fn(),
}))


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  window.history.replaceState({}, '', '/')

  getHealth.mockReset()

  getHealth.mockResolvedValue({
    status: 'ok',
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()

  window.history.replaceState({}, '', '/')
})


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function renderApp(path = '/') {
  window.history.replaceState({}, '', path)

  return render(<App />)
}

function getNavigationLink(name) {
  return within(
    screen.getByRole('navigation')
  ).getByRole('link', { name })
}

async function expectBackendOnline() {
  await waitFor(() => {
    expect(
      screen.getByText('Backend Online')
    ).toBeInTheDocument()
  })
}

async function settleRequests() {
  await act(async () => {
    await Promise.resolve()
  })
}

async function advancePolling(milliseconds) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(
      milliseconds
    )
  })
}


// ==========================================
// APPLICATION LAYOUT â€” 3 TESTS
// ==========================================

describe('Application layout', () => {

  it('renders the application branding', async () => {
    renderApp()

    expect(
      screen.getByRole('heading', {
        name: 'DevOps Copilot AI',
        exact: true,
      })
    ).toBeInTheDocument()

    expect(
      screen.getByText('Intelligent Monitoring')
    ).toBeInTheDocument()

    await expectBackendOnline()
  })

  it('renders the shared header and main content', async () => {
    renderApp()

    expect(
      screen.getByRole('heading', {
        name: 'Monitoring Console',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('main')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('navigation')
    ).toBeInTheDocument()

    await expectBackendOnline()
  })

  it('renders the shared application footer', async () => {
    renderApp()

    expect(
      screen.getByRole('contentinfo')
    ).toHaveTextContent(
      /Infrastructure Monitoring.*Incident Intelligence/i
    )

    await expectBackendOnline()
  })

})


// ==========================================
// APPLICATION ROUTING â€” 8 TESTS
// ==========================================

describe('Application routing', () => {

  it('renders the dashboard at the root route', async () => {
    renderApp('/')

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Dashboard Page',
      })
    ).toBeInTheDocument()

    await expectBackendOnline()
  })

  it('renders the monitoring route', async () => {
    renderApp('/monitoring')

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Monitoring Page',
      })
    ).toBeInTheDocument()

    await expectBackendOnline()
  })

  it('renders the incidents route', async () => {
    renderApp('/incidents')

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Incidents Page',
      })
    ).toBeInTheDocument()

    await expectBackendOnline()
  })
it('renders the AI Analysis route', async () => {
  renderApp('/ai-analysis')

  expect(
    await screen.findByRole('heading', {
      name: 'Mock AI Analysis Page',
    })
  ).toBeInTheDocument()

  expect(
    getNavigationLink('AI Analysis')
  ).toHaveAttribute('aria-current', 'page')

  await expectBackendOnline()
})
it('renders the Application Health route', async () => {
  renderApp('/applications')

  expect(
    await screen.findByRole('heading', {
      name: 'Mock Application Health Page',
    })
  ).toBeInTheDocument()

  expect(
    getNavigationLink('Application Health')
  ).toHaveAttribute('aria-current', 'page')

  expect(
    screen.queryByText(
      'This module is currently under development.'
    )
  ).not.toBeInTheDocument()

  await expectBackendOnline()
})

it('renders the System Logs route', async () => {
  renderApp('/logs')

  expect(
    await screen.findByRole('heading', {
      name: 'Mock System Logs Page',
    })
  ).toBeInTheDocument()

  expect(
    getNavigationLink('System Logs')
  ).toHaveAttribute('aria-current', 'page')

  expect(
    screen.queryByText(
      'This module is currently under development.'
    )
  ).not.toBeInTheDocument()

  await expectBackendOnline()
})

  it('renders the Settings page', async () => {
    renderApp('/settings')

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Settings Page',
      })
    ).toBeInTheDocument()

    expect(
      getNavigationLink('Settings')
    ).toHaveAttribute('aria-current', 'page')

    expect(
      screen.queryByText(
        'This module is currently under development.'
      )
    ).not.toBeInTheDocument()

    await expectBackendOnline()
  })

  it('renders a fallback for an unknown route', async () => {
    renderApp('/unknown-page')

    expect(
      screen.getByRole('heading', {
        name: 'Page Not Found',
      })
    ).toBeInTheDocument()

    await expectBackendOnline()
  })

})


// ==========================================
// SIDEBAR NAVIGATION â€” 5 TESTS
// ==========================================

describe('Sidebar navigation', () => {

  it('renders all seven navigation links', async () => {
    renderApp()

    const navigation =
      screen.getByRole('navigation')

    expect(
      within(navigation).getAllByRole('link')
    ).toHaveLength(7)

    const links = [
      ['Overview', '/'],
      ['Monitoring', '/monitoring'],
      ['Incidents', '/incidents'],
      ['AI Analysis', '/ai-analysis'],
      ['Application Health', '/applications'],
      ['System Logs', '/logs'],
      ['Settings', '/settings'],
    ]

    links.forEach(([name, path]) => {
      expect(
        getNavigationLink(name)
      ).toHaveAttribute('href', path)
    })

    await expectBackendOnline()
  })

  it('navigates between application pages', async () => {
    renderApp()

    await expectBackendOnline()

    fireEvent.click(
      getNavigationLink('Monitoring')
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Monitoring Page',
      })
    ).toBeInTheDocument()

    expect(
      window.location.pathname
    ).toBe('/monitoring')

    fireEvent.click(
      getNavigationLink('Incidents')
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Incidents Page',
      })
    ).toBeInTheDocument()

    expect(
      window.location.pathname
    ).toBe('/incidents')
  })

  it('highlights the currently active route', async () => {
    renderApp('/incidents')

    expect(
      getNavigationLink('Incidents')
    ).toHaveAttribute(
      'aria-current',
      'page'
    )

    expect(
      getNavigationLink('Overview')
    ).not.toHaveAttribute('aria-current')

    await expectBackendOnline()

    fireEvent.click(
      getNavigationLink('Overview')
    )

    await waitFor(() => {
      expect(
        getNavigationLink('Overview')
      ).toHaveAttribute(
        'aria-current',
        'page'
      )
    })

    expect(
      getNavigationLink('Incidents')
    ).not.toHaveAttribute('aria-current')
  })

  it('opens and closes mobile navigation', async () => {
    renderApp()

    await expectBackendOnline()

    const sidebar =
      screen.getByRole('complementary')

    expect(sidebar).toHaveClass(
      '-translate-x-full'
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Open navigation',
      })
    )

    expect(sidebar).toHaveClass(
      'translate-x-0'
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Close navigation',
      })
    )

    expect(sidebar).toHaveClass(
      '-translate-x-full'
    )
  })

  it('closes mobile navigation after selecting a page', async () => {
    renderApp()

    await expectBackendOnline()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Open navigation',
      })
    )

    expect(
      screen.getByRole('complementary')
    ).toHaveClass('translate-x-0')

    fireEvent.click(
      getNavigationLink('Monitoring')
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Mock Monitoring Page',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('complementary')
    ).toHaveClass('-translate-x-full')
  })

})


// ==========================================
// BACKEND CONNECTIVITY â€” 7 TESTS
// ==========================================

describe('Backend connectivity', () => {

  it('displays pending status before health check completes', async () => {
    let resolveHealth

    getHealth.mockReturnValue(
      new Promise((resolve) => {
        resolveHealth = resolve
      })
    )

    renderApp()

    expect(
      screen.getByText('Backend Not Connected')
    ).toBeInTheDocument()

    await act(async () => {
      resolveHealth({
        status: 'ok',
      })
    })

    expect(
      screen.getByText('Backend Online')
    ).toBeInTheDocument()
  })

  it('checks backend health on initial render', async () => {
    renderApp()

    await expectBackendOnline()

    expect(
      getHealth
    ).toHaveBeenCalledTimes(1)
  })

  it('displays online status for a healthy backend', async () => {
    getHealth.mockResolvedValue({
      status: 'ok',
    })

    renderApp()

    await expectBackendOnline()
  })

  it('displays offline status for an unhealthy response', async () => {
    getHealth.mockResolvedValue({
      status: 'error',
    })

    renderApp()

    expect(
      await screen.findByText('Backend Offline')
    ).toBeInTheDocument()
  })

  it('displays offline status when the request fails', async () => {
    getHealth.mockRejectedValue(
      new Error('Network unavailable')
    )

    renderApp()

    expect(
      await screen.findByText('Backend Offline')
    ).toBeInTheDocument()
  })

  it('recovers from offline to online status', async () => {
    vi.useFakeTimers()

    getHealth
      .mockRejectedValueOnce(
        new Error('Backend unavailable')
      )
      .mockResolvedValue({
        status: 'ok',
      })

    renderApp()

    await settleRequests()

    expect(
      screen.getByText('Backend Offline')
    ).toBeInTheDocument()

    await advancePolling(10000)

    expect(
      screen.getByText('Backend Online')
    ).toBeInTheDocument()

    expect(
      getHealth
    ).toHaveBeenCalledTimes(2)
  })

  it('detects a backend outage after initial success', async () => {
    vi.useFakeTimers()

    getHealth
      .mockResolvedValueOnce({
        status: 'ok',
      })
      .mockRejectedValue(
        new Error('Backend stopped')
      )

    renderApp()

    await settleRequests()

    expect(
      screen.getByText('Backend Online')
    ).toBeInTheDocument()

    await advancePolling(10000)

    expect(
      screen.getByText('Backend Offline')
    ).toBeInTheDocument()
  })

})


// ==========================================
// POLLING LIFECYCLE â€” 2 TESTS
// ==========================================

describe('Backend health polling lifecycle', () => {

  it('polls backend health every ten seconds after completion', async () => {
    vi.useFakeTimers()

    renderApp()

    await settleRequests()

    expect(
      getHealth
    ).toHaveBeenCalledTimes(1)

    await advancePolling(9999)

    expect(
      getHealth
    ).toHaveBeenCalledTimes(1)

    await advancePolling(1)

    expect(
      getHealth
    ).toHaveBeenCalledTimes(2)

    await advancePolling(10000)

    expect(
      getHealth
    ).toHaveBeenCalledTimes(3)
  })

  it('stops backend polling when the application unmounts', async () => {
    vi.useFakeTimers()

    const { unmount } = renderApp()

    await settleRequests()

    expect(
      getHealth
    ).toHaveBeenCalledTimes(1)

    unmount()

    await advancePolling(30000)

    expect(
      getHealth
    ).toHaveBeenCalledTimes(1)
  })

})
