import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Settings from '../pages/Settings'
import useSettings from '../hooks/useSettings'

vi.mock('../hooks/useSettings', () => ({
  default: vi.fn(),
}))

const createSettings = () => ({
  timestamp: '2026-12-16T15:00:00+05:30',

  application: {
    name: 'DevOps Copilot AI',
    version: '1.0.0',
    environment: 'development',
    operating_system: 'Windows',
    python_version: '3.12.10',
  },

  monitoring: {
    scope: 'local-host',
    metrics_collection_interval_seconds: 10,
    thresholds: {
      cpu: {
        warning: 70,
        critical: 90,
        unit: 'percent',
      },
      memory: {
        warning: 75,
        critical: 90,
        unit: 'percent',
      },
      disk: {
        warning: 80,
        critical: 95,
        unit: 'percent',
      },
    },
  },

  application_health: {
    request_timeout_seconds: 5,
    warning_response_time_ms: 500,
  },

  ai: {
    provider: 'Google Gemini',
    model: 'gemini-3.5-flash-lite',
    configured: true,
    configuration_status: 'CONFIGURED',
    connectivity_verified: false,
    automatic_remediation: false,
  },

  logging: {
    level: 'INFO',
    rotation_enabled: true,
    max_file_size_bytes: 5242880,
    max_file_size_mb: 5,
    backup_count: 3,
    encoding: 'utf-8',
  },

  storage: {
    database_engine: 'SQLite',
    database_file: 'devops_copilot.db',
    persistent_storage: true,
  },

  security: {
    settings_read_only: true,
    automatic_remediation: false,
    credentials_exposed: false,
  },
})

const refresh = vi.fn()

const createHookState = (overrides = {}) => ({
  settings: createSettings(),

  databaseStatistics: {
    database: 'devops_copilot.db',
    total_incidents: 2,
    total_metrics_records: 1200,
  },

  analysisStatistics: {
    total_analyses: 1,
    analyzed_incidents: 1,
  },

  loading: false,
  refreshing: false,
  error: null,
  statisticsError: null,

  lastUpdated: new Date(
    '2026-12-16T15:00:00+05:30',
  ),

  statisticsLastUpdated: new Date(
    '2026-12-16T15:00:00+05:30',
  ),

  configurationStatus: 'AVAILABLE',
  refresh,

  ...overrides,
})

function renderSettings(overrides = {}) {
  useSettings.mockReturnValue(
    createHookState(overrides),
  )

  return render(<Settings />)
}

describe('Settings page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    refresh.mockResolvedValue(true)
  })

  describe('Page structure', () => {
    it('renders the Settings heading', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Settings',
          level: 1,
        }),
      ).toBeInTheDocument()
    })

    it('renders the refresh button', () => {
      renderSettings()

      expect(
        screen.getByRole('button', {
          name: /refresh settings/i,
        }),
      ).toBeInTheDocument()
    })

    it('renders the read-only configuration notice', () => {
      renderSettings()

      expect(
        screen.getByText('Read-Only Configuration'),
      ).toBeInTheDocument()
    })

    it('renders the successful configuration banner', () => {
      renderSettings()

      expect(
        screen.getByText(
          'Configuration retrieved successfully',
        ),
      ).toBeInTheDocument()
    })

    it('displays the application version', () => {
      renderSettings()

      expect(
        screen.getAllByText('v1.0.0').length,
      ).toBeGreaterThan(0)
    })

    it('displays the development environment', () => {
      renderSettings()

      expect(
        screen.getAllByText(/^development$/i).length,
      ).toBeGreaterThan(0)
    })

    it('displays the configured AI status', () => {
      renderSettings()

      expect(
        screen.getAllByText(/^configured$/i).length,
      ).toBeGreaterThan(0)
    })

    it('displays read-only settings access', () => {
      renderSettings()

      expect(
        screen.getAllByText(/^read only$/i).length,
      ).toBeGreaterThan(0)
    })
  })

  describe('Configuration sections', () => {
    it('renders application information', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Application Information',
        }),
      ).toBeInTheDocument()
    })

    it('renders infrastructure configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Infrastructure Configuration',
        }),
      ).toBeInTheDocument()
    })

    it('renders monitoring thresholds', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Monitoring Thresholds',
        }),
      ).toBeInTheDocument()
    })

    it('renders CPU utilization thresholds', () => {
      renderSettings()

      expect(
        screen.getByText('CPU Utilization'),
      ).toBeInTheDocument()
    })

    it('renders memory utilization thresholds', () => {
      renderSettings()

      expect(
        screen.getByText('Memory Utilization'),
      ).toBeInTheDocument()
    })

    it('renders disk utilization thresholds', () => {
      renderSettings()

      expect(
        screen.getByText('Disk Utilization'),
      ).toBeInTheDocument()
    })

    it('renders application health configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Application Health Configuration',
        }),
      ).toBeInTheDocument()
    })

    it('renders AI configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'AI Configuration',
        }),
      ).toBeInTheDocument()
    })

    it('displays the configured Gemini model', () => {
      renderSettings()

      expect(
        screen.getByText('gemini-3.5-flash-lite'),
      ).toBeInTheDocument()
    })

    it('renders logging configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Logging Configuration',
        }),
      ).toBeInTheDocument()
    })

    it('renders storage configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Storage Configuration',
        }),
      ).toBeInTheDocument()
    })

    it('renders security configuration', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Security Configuration',
        }),
      ).toBeInTheDocument()
    })
  })

  describe('Database statistics', () => {
    it('renders the database statistics section', () => {
      renderSettings()

      expect(
        screen.getByRole('heading', {
          name: 'Database Statistics',
        }),
      ).toBeInTheDocument()
    })

    it('renders stored metrics and incident labels', () => {
      renderSettings()

      expect(
        screen.getByText('Stored Metrics'),
      ).toBeInTheDocument()

      expect(
        screen.getByText('Stored Incidents'),
      ).toBeInTheDocument()
    })

    it('renders AI investigation statistics', () => {
      renderSettings()

      expect(
        screen.getByText('AI Investigations'),
      ).toBeInTheDocument()

      expect(
        screen.getByText('Analyzed Incidents'),
      ).toBeInTheDocument()
    })

    it('displays the stored metrics count', () => {
      renderSettings()

      expect(
        screen.getByText((1200).toLocaleString()),
      ).toBeInTheDocument()
    })
  })

  describe('Loading, refresh and error handling', () => {
    it('displays the initial loading state', () => {
      renderSettings({
        settings: null,
        databaseStatistics: null,
        analysisStatistics: null,
        loading: true,
        lastUpdated: null,
        configurationStatus: 'PENDING',
      })

      expect(
        screen.getByText(
          /retrieving application settings/i,
        ),
      ).toBeInTheDocument()
    })

    it('disables refresh while loading', () => {
      renderSettings({
        loading: true,
      })

      expect(
        screen.getByRole('button', {
          name: /refresh/i,
        }),
      ).toBeDisabled()
    })

    it('calls refresh when the refresh button is clicked', () => {
      renderSettings()

      fireEvent.click(
        screen.getByRole('button', {
          name: /refresh settings/i,
        }),
      )

      expect(refresh).toHaveBeenCalledTimes(1)
    })

    it('disables refresh during an active request', () => {
      renderSettings({
        refreshing: true,
      })

      expect(
        screen.getByRole('button', {
          name: /refreshing/i,
        }),
      ).toBeDisabled()
    })

    it('displays the configuration outage message', () => {
      renderSettings({
        error: 'Network Error',
        configurationStatus: 'UNAVAILABLE',
      })

      expect(
        screen.getByText('Configuration unavailable'),
      ).toBeInTheDocument()

      expect(
        screen.getByText('Network Error'),
      ).toBeInTheDocument()
    })

    it('displays the stale configuration warning', () => {
      renderSettings({
        error: 'Network Error',
        configurationStatus: 'UNAVAILABLE',
      })

      expect(
        screen.getByText(
          /displaying previously retrieved settings/i,
        ),
      ).toBeInTheDocument()

      expect(
        screen.getAllByText('v1.0.0').length,
      ).toBeGreaterThan(0)
    })

    it('displays independent statistics errors', () => {
      renderSettings({
        statisticsError: 'Database statistics unavailable',
      })

      expect(
        screen.getByText(
          /statistics partially or fully unavailable/i,
        ),
      ).toBeInTheDocument()

      expect(
        screen.getByText(
          'Database statistics unavailable',
        ),
      ).toBeInTheDocument()

      expect(
        screen.getByText(
          'Configuration retrieved successfully',
        ),
      ).toBeInTheDocument()
    })
  })
})