import { describe, it, expect, vi } from 'vitest'

import {
  render,
  screen,
  fireEvent,
  within,
} from '@testing-library/react'

import IncidentFilters from '../components/IncidentFilters'
import IncidentTable from '../components/IncidentTable'


// ==========================================
// INCIDENT FILTER TESTS
// ==========================================

describe('IncidentFilters', () => {

  it('renders all filter controls', () => {
    render(<IncidentFilters />)

    expect(
      screen.getByRole('searchbox', {
        name: 'Search Incidents',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Severity')
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Status')
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Affected Resource')
    ).toBeInTheDocument()
  })

  it('disables reset when no filters are active', () => {
    render(<IncidentFilters />)

    expect(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    ).toBeDisabled()
  })

  it('calls the search change handler', () => {
    const onSearchChange = vi.fn()

    render(
      <IncidentFilters
        onSearchChange={onSearchChange}
      />
    )

    fireEvent.change(
      screen.getByRole('searchbox'),
      {
        target: { value: 'CPU' },
      }
    )

    expect(onSearchChange).toHaveBeenCalledWith('CPU')
  })

  it('calls the severity change handler', () => {
    const onSeverityChange = vi.fn()

    render(
      <IncidentFilters
        onSeverityChange={onSeverityChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Severity'),
      {
        target: { value: 'CRITICAL' },
      }
    )

    expect(
      onSeverityChange
    ).toHaveBeenCalledWith('CRITICAL')
  })

  it('calls the status change handler', () => {
    const onStatusChange = vi.fn()

    render(
      <IncidentFilters
        onStatusChange={onStatusChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Status'),
      {
        target: { value: 'OPEN' },
      }
    )

    expect(
      onStatusChange
    ).toHaveBeenCalledWith('OPEN')
  })

  it('renders available resource options', () => {
    render(
      <IncidentFilters
        resources={['CPU', 'Memory', 'Disk']}
      />
    )

    const resourceSelect =
      screen.getByLabelText('Affected Resource')

    expect(
      within(resourceSelect).getAllByRole('option')
    ).toHaveLength(4)

    expect(
      within(resourceSelect).getByRole('option', {
        name: 'Memory',
      })
    ).toBeInTheDocument()
  })

  it('calls the resource change handler', () => {
    const onResourceChange = vi.fn()

    render(
      <IncidentFilters
        resources={['CPU', 'Memory']}
        onResourceChange={onResourceChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Affected Resource'),
      {
        target: { value: 'Memory' },
      }
    )

    expect(
      onResourceChange
    ).toHaveBeenCalledWith('Memory')
  })

  it('displays active filter information', () => {
    render(
      <IncidentFilters severity="WARNING" />
    )

    expect(
      screen.getByText('Filters Active')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    ).toBeEnabled()
  })

  it('calls the reset handler', () => {
    const onReset = vi.fn()

    render(
      <IncidentFilters
        search="CPU"
        onReset={onReset}
      />
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Filters',
      })
    )

    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('displays filtered and total incident counts', () => {
    render(
      <IncidentFilters
        totalCount={15}
        filteredCount={4}
      />
    )

    const countText = screen.getByText('Showing', {
      exact: false,
      selector: 'p',
    })

    expect(countText).toHaveTextContent(
      'Showing 4 of 15 incidents'
    )
  })

})


// ==========================================
// INCIDENT TABLE TESTS
// ==========================================

describe('IncidentTable', () => {

  const incidents = [
    {
      incident_id: 'INC-CPU-TEST-001',
      title: 'High CPU Usage',
      affected_resource: 'CPU',
      category: 'SYSTEM',
      severity: 'CRITICAL',
      status: 'OPEN',
      occurrences: 5,
      updated_at: '2026-12-15T13:00:00+05:30',
    },
    {
      incident_id: 'INC-MEM-TEST-002',
      title: 'High Memory Usage',
      affected_resource: 'Memory',
      category: 'SYSTEM',
      severity: 'WARNING',
      status: 'RESOLVED',
      occurrences: 3,
      updated_at: '2026-12-15T13:10:00+05:30',
    },
  ]

  it('renders the incident records heading', () => {
    render(<IncidentTable />)

    expect(
      screen.getByRole('heading', {
        name: 'Incident Records',
      })
    ).toBeInTheDocument()
  })

  it('renders an empty state without incidents', () => {
    render(<IncidentTable />)

    expect(
      screen.getByText('No incidents found')
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('table')
    ).not.toBeInTheDocument()
  })

  it('renders a loading state', () => {
    render(
      <IncidentTable
        incidents={incidents}
        loading={true}
      />
    )

    expect(
      screen.getByText('Loading incident records...')
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('table')
    ).not.toBeInTheDocument()
  })

  it('renders all incident records', () => {
    render(
      <IncidentTable incidents={incidents} />
    )

    expect(
      screen.getByText('High CPU Usage')
    ).toBeInTheDocument()

    expect(
      screen.getByText('High Memory Usage')
    ).toBeInTheDocument()

    expect(
      screen.getAllByRole('row')
    ).toHaveLength(3)
  })

  it('renders severity and status badges', () => {
    render(
      <IncidentTable incidents={incidents} />
    )

    expect(
      screen.getByText('Critical')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Warning')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Open')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Resolved')
    ).toBeInTheDocument()
  })

  it('renders resource names and occurrence counts', () => {
    render(
      <IncidentTable incidents={incidents} />
    )

    const cpuRow = screen.getByRole('row', {
      name: /High CPU Usage/i,
    })

    expect(
      within(cpuRow).getByText('CPU')
    ).toBeInTheDocument()

    expect(
      within(cpuRow).getByText('5')
    ).toBeInTheDocument()
  })

  it('displays the correct incident count', () => {
    render(
      <IncidentTable incidents={incidents} />
    )

    expect(
      screen.getByText('2 incidents')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Showing 2 incident records')
    ).toBeInTheDocument()
  })

  it('calls the incident selection handler', () => {
    const onViewIncident = vi.fn()

    render(
      <IncidentTable
        incidents={incidents}
        onViewIncident={onViewIncident}
      />
    )

    const cpuRow = screen.getByRole('row', {
      name: /High CPU Usage/i,
    })

    fireEvent.click(
      within(cpuRow).getByRole('button', {
        name: 'View Details',
      })
    )

    expect(
      onViewIncident
    ).toHaveBeenCalledWith(incidents[0])
  })

  it('disables view buttons without a handler', () => {
    render(
      <IncidentTable incidents={incidents} />
    )

    const buttons = screen.getAllByRole('button', {
      name: 'View Details',
    })

    buttons.forEach((button) => {
      expect(button).toBeDisabled()
    })
  })

  it('handles missing resource data and invalid timestamps', () => {
    render(
      <IncidentTable
        incidents={[
          {
            incident_id: 'INC-TEST-003',
            title: 'Incomplete Incident',
            severity: 'WARNING',
            status: 'OPEN',
            updated_at: 'invalid-date',
          },
        ]}
      />
    )

    expect(
      screen.getByText('Incomplete Incident')
    ).toBeInTheDocument()

    expect(
      screen.getAllByText('--')
    ).toHaveLength(3)

    expect(
      screen.getByText('0')
    ).toBeInTheDocument()
  })

})