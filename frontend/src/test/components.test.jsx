import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Cpu } from 'lucide-react'

import SeverityBadge from '../components/SeverityBadge'
import StatusBadge from '../components/StatusBadge'
import MetricCard from '../components/MetricCard'
import MonitoringScope from '../components/MonitoringScope'
import IncidentSummary from '../components/IncidentSummary'


// ==========================================
// SEVERITY BADGE TESTS
// ==========================================

describe('SeverityBadge', () => {

  it('renders critical severity', () => {
    render(<SeverityBadge severity="CRITICAL" />)

    expect(screen.getByText('Critical')).toHaveClass(
      'text-red-400'
    )
  })

  it('renders warning severity', () => {
    render(<SeverityBadge severity="WARNING" />)

    expect(screen.getByText('Warning')).toHaveClass(
      'text-amber-400'
    )
  })

  it('renders informational severity', () => {
    render(<SeverityBadge severity="INFO" />)

    expect(screen.getByText('Info')).toHaveClass(
      'text-blue-400'
    )
  })

  it('supports lowercase severity', () => {
    render(<SeverityBadge severity="critical" />)

    expect(
      screen.getByText('Critical')
    ).toBeInTheDocument()
  })

  it('handles unsupported severity', () => {
    render(<SeverityBadge severity="INVALID" />)

    expect(
      screen.getByText('Unknown')
    ).toBeInTheDocument()
  })

  it('handles missing severity', () => {
    render(<SeverityBadge />)

    expect(
      screen.getByText('Unknown')
    ).toBeInTheDocument()
  })

})


// ==========================================
// STATUS BADGE TESTS
// ==========================================

describe('StatusBadge', () => {

  it('renders open incident status', () => {
    render(<StatusBadge status="OPEN" />)

    expect(screen.getByText('Open')).toHaveClass(
      'text-amber-400'
    )
  })

  it('renders resolved incident status', () => {
    render(<StatusBadge status="RESOLVED" />)

    expect(screen.getByText('Resolved')).toHaveClass(
      'text-emerald-400'
    )
  })

  it('supports lowercase status', () => {
    render(<StatusBadge status="resolved" />)

    expect(
      screen.getByText('Resolved')
    ).toBeInTheDocument()
  })

  it('handles unsupported status', () => {
    render(<StatusBadge status="INVALID" />)

    expect(
      screen.getByText('Unknown')
    ).toBeInTheDocument()
  })

  it('handles missing status', () => {
    render(<StatusBadge />)

    expect(
      screen.getByText('Unknown')
    ).toBeInTheDocument()
  })

})


// ==========================================
// METRIC CARD TESTS
// ==========================================

describe('MetricCard', () => {

  const defaultProps = {
    title: 'CPU Usage',
    value: 45.5,
    status: 'NORMAL',
    icon: Cpu,
    description: 'Current processor utilization',
  }

  function renderCard(overrides = {}) {
    return render(
      <MetricCard
        {...defaultProps}
        {...overrides}
      />
    )
  }

  it('renders the metric title and description', () => {
    renderCard()

    expect(
      screen.getByRole('heading', {
        name: 'CPU Usage',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByText('Current processor utilization')
    ).toBeInTheDocument()
  })

  it('formats percentage values correctly', () => {
    renderCard({ value: 45.56 })

    expect(
      screen.getByText('45.6%')
    ).toBeInTheDocument()
  })

  it('renders normal status', () => {
    renderCard()

    expect(screen.getByText('Normal')).toHaveClass(
      'text-emerald-400'
    )
  })

  it('renders warning status', () => {
    renderCard({
      value: 80,
      status: 'WARNING',
    })

    expect(screen.getByText('Warning')).toHaveClass(
      'text-amber-400'
    )
  })

  it('renders critical status', () => {
    renderCard({
      value: 95,
      status: 'CRITICAL',
    })

    expect(screen.getByText('Critical')).toHaveClass(
      'text-red-400'
    )
  })

  it('renders unavailable status and missing value', () => {
    renderCard({
      value: null,
      status: 'UNKNOWN',
    })

    expect(
      screen.getByText('Unavailable')
    ).toBeInTheDocument()

    expect(
      screen.getByText('--')
    ).toBeInTheDocument()
  })

  it('exposes an accessible progress bar', () => {
    renderCard()

    const progress = screen.getByRole('progressbar', {
      name: 'CPU Usage',
    })

    expect(progress).toHaveAttribute(
      'aria-valuenow',
      '45.5'
    )

    expect(progress).toHaveAttribute(
      'aria-valuemin',
      '0'
    )

    expect(progress).toHaveAttribute(
      'aria-valuemax',
      '100'
    )
  })

  it('clamps progress values above 100', () => {
    renderCard({ value: 150 })

    expect(
      screen.getByRole('progressbar')
    ).toHaveAttribute('aria-valuenow', '100')
  })

  it('clamps negative progress values to zero', () => {
    renderCard({ value: -20 })

    expect(
      screen.getByRole('progressbar')
    ).toHaveAttribute('aria-valuenow', '0')
  })

  it('handles non-finite metric values', () => {
    renderCard({ value: NaN })

    expect(
      screen.getByText('--')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('progressbar')
    ).not.toHaveAttribute('aria-valuenow')
  })

})


// ==========================================
// MONITORING SCOPE TESTS
// ==========================================

describe('MonitoringScope', () => {

  it('renders the local development environment', () => {
    render(
      <MonitoringScope
        environment={{
          app_env: 'development',
          monitoring_scope: 'local-host',
          operating_system: 'Windows',
        }}
      />
    )

    expect(
      screen.getByText('Development')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Local Host')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Windows')
    ).toBeInTheDocument()
  })

  it('renders the Docker environment', () => {
    render(
      <MonitoringScope
        environment={{
          app_env: 'docker',
          monitoring_scope: 'linux-container-environment',
          operating_system: 'Linux',
        }}
      />
    )

    expect(
      screen.getByText('Docker')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Linux Container Environment')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Linux')
    ).toBeInTheDocument()
  })

  it('displays the Docker monitoring disclaimer', () => {
    render(
      <MonitoringScope
        environment={{
          app_env: 'docker',
        }}
      />
    )

    expect(
      screen.getByText(/may differ from Windows host utilization/i)
    ).toBeInTheDocument()
  })

  it('handles missing environment properties', () => {
    render(
      <MonitoringScope environment={{}} />
    )

    expect(
      screen.getAllByText('Unknown')
    ).toHaveLength(3)
  })

  it('renders nothing without environment data', () => {
    const { container } = render(
      <MonitoringScope />
    )

    expect(container).toBeEmptyDOMElement()
  })

})


// ==========================================
// INCIDENT SUMMARY TESTS
// ==========================================

describe('IncidentSummary', () => {

  const summary = {
    total_incidents: 15,
    open_incidents: 7,
    critical_incidents: 3,
    warning_incidents: 4,
    resolved_incidents: 8,
  }

  it('renders the incident overview heading', () => {
    render(<IncidentSummary summary={summary} />)

    expect(
      screen.getByRole('heading', {
        name: 'Incident Overview',
      })
    ).toBeInTheDocument()
  })

  it('renders all five incident categories', () => {
    render(<IncidentSummary summary={summary} />)

    const categories = [
      'Total Incidents',
      'Open Incidents',
      'Critical Incidents',
      'Warning Incidents',
      'Resolved Incidents',
    ]

    categories.forEach((category) => {
      expect(
        screen.getByText(category)
      ).toBeInTheDocument()
    })
  })

  it('renders the correct incident counts', () => {
    render(<IncidentSummary summary={summary} />)

    const counts = screen.getAllByRole('heading', {
      level: 3,
    })

    expect(
      counts.map((count) => count.textContent)
    ).toEqual(['15', '7', '3', '4', '8'])
  })

  it('handles unavailable summary data', () => {
    render(<IncidentSummary />)

    expect(
      screen.getAllByText('--')
    ).toHaveLength(5)
  })

  it('hides incident counts while loading', () => {
    const { container } = render(
      <IncidentSummary
        summary={summary}
        loading={true}
      />
    )

    expect(
      screen.queryAllByRole('heading', {
        level: 3,
      })
    ).toHaveLength(0)

    expect(
      container.querySelectorAll('.animate-pulse')
    ).toHaveLength(5)
  })

})