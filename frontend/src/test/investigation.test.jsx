import { describe, it, expect, vi } from 'vitest'

import {
  render,
  screen,
  fireEvent,
} from '@testing-library/react'

import IncidentDetails from '../components/IncidentDetails'
import AIAnalysisReport from '../components/AIAnalysisReport'
import AnalysisHistory from '../components/AnalysisHistory'


// ==========================================
// MOCK INCIDENT DATA
// ==========================================

const incident = {
  incident_id: 'INC-TEST-001',
  incident_key: 'cpu',
  title: 'High CPU Usage',
  affected_resource: 'CPU',
  severity: 'CRITICAL',
  status: 'OPEN',
  current_value: 95,
  threshold: 90,
  occurrences: 5,
  message: 'CPU utilization exceeded the critical threshold.',
  created_at: '2026-12-15T13:00:00+05:30',
  updated_at: '2026-12-15T13:10:00+05:30',
  resolved_at: null,
}


// ==========================================
// MOCK AI ANALYSIS DATA
// ==========================================

const report = {
  analysis_id: 'ANA-TEST-001',
  incident_id: 'INC-TEST-001',
  model: 'test-ai-model',
  generated_at: '2026-12-15T13:15:00+05:30',
  analysis_type: 'EVIDENCE_BASED',
  priority: 'HIGH',
  evidence_coverage: 'HIGH',

  analysis: {
    summary: 'CPU utilization exceeded the configured threshold.',
    observed_facts: [
      'CPU utilization reached 95 percent.',
    ],
    potential_root_causes: [
      'A resource-intensive process may be running.',
    ],
    impact_assessment: 'Application performance may degrade.',
    troubleshooting_steps: [
      'Inspect running processes.',
      'Review CPU utilization history.',
    ],
    preventive_recommendations: [
      'Configure proactive resource alerts.',
    ],
    missing_evidence: [
      'Process execution history',
    ],
    priority: 'HIGH',
  },

  evidence_quality: {
    evidence_coverage: 'HIGH',
    available_sources: [
      'historical_metrics',
      'live_metrics',
    ],
    missing_evidence: [
      'Process execution history',
    ],
    limitations: [
      'Live metrics may differ from incident-time metrics.',
    ],
  },
}


// ==========================================
// INCIDENT DETAILS TESTS
// ==========================================

describe('IncidentDetails', () => {

  it('renders nothing without an incident', () => {
    const { container } = render(
      <IncidentDetails />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders incident identity and badges', () => {
    render(<IncidentDetails incident={incident} />)

    expect(
      screen.getByText('High CPU Usage')
    ).toBeInTheDocument()

    expect(
      screen.getByText('INC-TEST-001')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Critical')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Open')
    ).toBeInTheDocument()
  })

  it('formats resource utilization percentages', () => {
    render(<IncidentDetails incident={incident} />)

    expect(
      screen.getAllByText('95.0%')
    ).toHaveLength(2)

    expect(
      screen.getByText('90.0%')
    ).toBeInTheDocument()
  })

  it('calculates threshold differences correctly', () => {
    render(<IncidentDetails incident={incident} />)

    expect(
      screen.getByText(
        /5.0 percentage points at or above the threshold/i
      )
    ).toBeInTheDocument()
  })

  it('formats application latency in milliseconds', () => {
    render(
      <IncidentDetails
        incident={{
          ...incident,
          incident_key: 'application_latency',
          current_value: 750,
          threshold: 500,
        }}
      />
    )

    expect(
      screen.getByText('750.0 ms')
    ).toBeInTheDocument()

    expect(
      screen.getByText('500.0 ms')
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        'Resource Utilization at Last Detection'
      )
    ).not.toBeInTheDocument()
  })

  it('renders incident description and timeline', () => {
    render(<IncidentDetails incident={incident} />)

    expect(
      screen.getByText(incident.message)
    ).toBeInTheDocument()

    expect(
      screen.getByText('Incident Timeline')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Not resolved')
    ).toBeInTheDocument()
  })

  it('handles missing incident metric values', () => {
    render(
      <IncidentDetails
        incident={{
          ...incident,
          current_value: null,
          threshold: null,
          message: null,
        }}
      />
    )

    expect(
      screen.getAllByText('--')
    ).toHaveLength(2)

    expect(
      screen.getByText('No description available.')
    ).toBeInTheDocument()
  })

  it('calls the close incident handler', () => {
    const onClose = vi.fn()

    render(
      <IncidentDetails
        incident={incident}
        onClose={onClose}
      />
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Close incident details',
      })
    )

    expect(onClose).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// AI ANALYSIS REPORT TESTS
// ==========================================

describe('AIAnalysisReport', () => {

  it('renders nothing without a report', () => {
    const { container } = render(
      <AIAnalysisReport />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders report heading and metadata', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByRole('heading', {
        name: 'AI Incident Analysis',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByText('test-ai-model')
    ).toBeInTheDocument()

    expect(
      screen.getByText('EVIDENCE BASED')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Report ID: ANA-TEST-001')
    ).toBeInTheDocument()
  })

  it('renders priority and evidence coverage badges', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText('HIGH Priority')
    ).toHaveClass('text-orange-400')

    expect(
      screen.getByText('HIGH Evidence Coverage')
    ).toHaveClass('text-emerald-400')
  })

  it('renders the executive summary', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText(report.analysis.summary)
    ).toBeInTheDocument()
  })

  it('renders available evidence sources', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText('historical metrics')
    ).toBeInTheDocument()

    expect(
      screen.getByText('live metrics')
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /does not represent confidence in a root cause/i
      )
    ).toBeInTheDocument()
  })

  it('renders observed facts and potential root causes', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText(
        report.analysis.observed_facts[0]
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        report.analysis.potential_root_causes[0]
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /not confirmed root causes/i
      )
    ).toBeInTheDocument()
  })

  it('renders troubleshooting and preventive recommendations', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText('Inspect running processes.')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Review CPU utilization history.')
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Configure proactive resource alerts.'
      )
    ).toBeInTheDocument()
  })

  it('deduplicates missing evidence entries', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getAllByText('Process execution history')
    ).toHaveLength(1)
  })

  it('renders evidence limitations and safety disclaimer', () => {
    render(<AIAnalysisReport report={report} />)

    expect(
      screen.getByText(
        'Live metrics may differ from incident-time metrics.'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /No remediation commands are executed automatically/i
      )
    ).toBeInTheDocument()
  })

  it('handles incomplete AI analysis data', () => {
    render(
      <AIAnalysisReport
        report={{
          analysis: {},
        }}
      />
    )

    expect(
      screen.getByText('UNKNOWN Priority')
    ).toBeInTheDocument()

    expect(
      screen.getByText('UNKNOWN Evidence Coverage')
    ).toBeInTheDocument()

    expect(
      screen.getByText('No summary available.')
    ).toBeInTheDocument()

    expect(
      screen.getByText('No evidence sources reported.')
    ).toBeInTheDocument()
  })

})


// ==========================================
// ANALYSIS HISTORY TESTS
// ==========================================

describe('AnalysisHistory', () => {

  const reports = [
    report,
    {
      ...report,
      analysis_id: 'ANA-TEST-002',
      priority: 'MEDIUM',
      evidence_coverage: 'LOW',
      analysis: {
        ...report.analysis,
        summary: 'Previous incident investigation.',
      },
    },
  ]

  it('renders the history heading', () => {
    render(<AnalysisHistory />)

    expect(
      screen.getByRole('heading', {
        name: 'AI Analysis History',
      })
    ).toBeInTheDocument()
  })

  it('renders an empty history state', () => {
    render(<AnalysisHistory />)

    expect(
      screen.getByText('No AI analyses available')
    ).toBeInTheDocument()

    expect(
      screen.getByText('0 saved AI analysis report(s)')
    ).toBeInTheDocument()
  })

  it('renders a loading state', () => {
    render(
      <AnalysisHistory
        analyses={reports}
        loading={true}
      />
    )

    expect(
      screen.getByText('Loading saved AI reports...')
    ).toBeInTheDocument()

    expect(
      screen.queryByText('ANA-TEST-001')
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Refresh History',
      })
    ).toBeDisabled()
  })

  it('renders an error message', () => {
    render(
      <AnalysisHistory
        error="Unable to connect to backend"
      />
    )

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(
      'Unable to connect to backend'
    )
  })

  it('renders saved analysis records', () => {
    render(
      <AnalysisHistory analyses={reports} />
    )

    expect(
      screen.getByText('ANA-TEST-001')
    ).toBeInTheDocument()

    expect(
      screen.getByText('ANA-TEST-002')
    ).toBeInTheDocument()

    expect(
      screen.getByText('2 saved AI analysis report(s)')
    ).toBeInTheDocument()
  })

it('does not display a misleading latest badge', () => {
    render(
      <AnalysisHistory analyses={reports} />
    )

expect(
  screen.queryByText('Latest')
).not.toBeInTheDocument()
  })

  it('calls the report selection handler', () => {
    const onSelectAnalysis = vi.fn()

    render(
      <AnalysisHistory
        analyses={reports}
        onSelectAnalysis={onSelectAnalysis}
      />
    )

    const buttons = screen.getAllByRole('button', {
      name: 'View Report',
    })

    fireEvent.click(buttons[1])

    expect(
      onSelectAnalysis
    ).toHaveBeenCalledWith(reports[1])
  })

  it('marks the selected report as being viewed', () => {
    render(
      <AnalysisHistory
        analyses={reports}
        selectedAnalysisId="ANA-TEST-001"
        onSelectAnalysis={vi.fn()}
      />
    )

    expect(
      screen.getByRole('button', {
        name: 'Viewing Report',
      })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls the refresh history handler', () => {
    const onRefresh = vi.fn()

    render(
      <AnalysisHistory onRefresh={onRefresh} />
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh History',
      })
    )

    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('disables action buttons without handlers', () => {
    render(
      <AnalysisHistory analyses={reports} />
    )

    expect(
      screen.getByRole('button', {
        name: 'Refresh History',
      })
    ).toBeDisabled()

    screen.getAllByRole('button', {
      name: 'View Report',
    }).forEach((button) => {
      expect(button).toBeDisabled()
    })
  })

})