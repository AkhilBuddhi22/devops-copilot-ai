import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import useSettings from '../hooks/useSettings'

import {
  getSettings,
  getDatabaseStatistics,
  getAnalysisStatistics,
} from '../services/api'

vi.mock('../services/api', () => ({
  getSettings: vi.fn(),
  getDatabaseStatistics: vi.fn(),
  getAnalysisStatistics: vi.fn(),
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

const createDatabaseStatistics = () => ({
  database: 'devops_copilot.db',
  total_incidents: 2,
  total_metrics_records: 1200,
})

const createAnalysisStatistics = () => ({
  total_analyses: 1,
  analyzed_incidents: 1,
})

async function renderLoadedHook() {
  const hook = renderHook(() => useSettings())

  await waitFor(() => {
    expect(hook.result.current.loading).toBe(false)
  })

  return hook
}

describe('useSettings', () => {
  beforeEach(() => {
    vi.resetAllMocks()

    getSettings.mockResolvedValue(createSettings())

    getDatabaseStatistics.mockResolvedValue(
      createDatabaseStatistics(),
    )

    getAnalysisStatistics.mockResolvedValue(
      createAnalysisStatistics(),
    )
  })

  describe('Initial configuration retrieval', () => {
    it('starts in a loading state', () => {
      const { result } = renderHook(() => useSettings())

      expect(result.current.loading).toBe(true)
      expect(result.current.settings).toBeNull()
    })

    it('retrieves application settings', async () => {
      const { result } = await renderLoadedHook()

      expect(result.current.settings).toEqual(
        createSettings(),
      )
    })

    it('retrieves database statistics', async () => {
      const { result } = await renderLoadedHook()

      expect(result.current.databaseStatistics).toEqual(
        createDatabaseStatistics(),
      )
    })

    it('retrieves AI analysis statistics', async () => {
      const { result } = await renderLoadedHook()

      expect(result.current.analysisStatistics).toEqual(
        createAnalysisStatistics(),
      )
    })

    it('marks configuration as available', async () => {
      const { result } = await renderLoadedHook()

      expect(result.current.configurationStatus).toBe(
        'AVAILABLE',
      )
      expect(result.current.error).toBeNull()
    })

    it('records successful retrieval timestamps', async () => {
      const { result } = await renderLoadedHook()

      expect(result.current.lastUpdated).toBeInstanceOf(Date)

      expect(
        result.current.statisticsLastUpdated,
      ).toBeInstanceOf(Date)
    })
  })

  describe('Configuration response validation', () => {
    it('rejects a null settings response', async () => {
      getSettings.mockResolvedValue(null)

      const { result } = await renderLoadedHook()

      expect(result.current.error).toBe(
        'Invalid settings response',
      )
    })

    it('rejects an array settings response', async () => {
      getSettings.mockResolvedValue([])

      const { result } = await renderLoadedHook()

      expect(result.current.configurationStatus).toBe(
        'UNAVAILABLE',
      )
    })

    it('rejects a missing application section', async () => {
      const settings = createSettings()

      delete settings.application

      getSettings.mockResolvedValue(settings)

      const { result } = await renderLoadedHook()

      expect(result.current.settings).toBeNull()
    })

    it('rejects an invalid timestamp', async () => {
      getSettings.mockResolvedValue({
        ...createSettings(),
        timestamp: 'invalid-timestamp',
      })

      const { result } = await renderLoadedHook()

      expect(result.current.error).toBe(
        'Invalid settings response',
      )
    })

    it('rejects missing monitoring thresholds', async () => {
      const settings = createSettings()

      delete settings.monitoring.thresholds

      getSettings.mockResolvedValue(settings)

      const { result } = await renderLoadedHook()

      expect(result.current.settings).toBeNull()
    })

    it('rejects a missing CPU threshold', async () => {
      const settings = createSettings()

      delete settings.monitoring.thresholds.cpu

      getSettings.mockResolvedValue(settings)

      const { result } = await renderLoadedHook()

      expect(result.current.error).toBe(
        'Invalid settings response',
      )
    })

    it('rejects nonnumeric threshold values', async () => {
      const settings = createSettings()

      settings.monitoring.thresholds.memory.warning = '75'

      getSettings.mockResolvedValue(settings)

      const { result } = await renderLoadedHook()

      expect(result.current.settings).toBeNull()
    })
  })

  describe('Manual refresh', () => {
    it('exposes a refresh function', async () => {
      const { result } = await renderLoadedHook()

      expect(typeof result.current.refresh).toBe('function')
    })

    it('retrieves all endpoints again on refresh', async () => {
      const { result } = await renderLoadedHook()

      await act(async () => {
        await result.current.refresh()
      })

      expect(getSettings).toHaveBeenCalledTimes(2)

      expect(
        getDatabaseStatistics,
      ).toHaveBeenCalledTimes(2)

      expect(
        getAnalysisStatistics,
      ).toHaveBeenCalledTimes(2)
    })

    it('updates configuration after refresh', async () => {
      const { result } = await renderLoadedHook()

      const updated = createSettings()

      updated.application.version = '0.7.0'

      getSettings.mockResolvedValue(updated)

      await act(async () => {
        await result.current.refresh()
      })

      expect(
        result.current.settings.application.version,
      ).toBe('0.7.0')
    })

    it('returns true after a successful refresh', async () => {
      const { result } = await renderLoadedHook()

      let successful

      await act(async () => {
        successful = await result.current.refresh()
      })

      expect(successful).toBe(true)
    })

    it('clears the refreshing state after completion', async () => {
      const { result } = await renderLoadedHook()

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.refreshing).toBe(false)
    })
  })

  describe('Error handling and recovery', () => {
    it('handles an initial network failure', async () => {
      getSettings.mockRejectedValue(
        new Error('Network Error'),
      )

      const { result } = await renderLoadedHook()

      expect(result.current.error).toBe('Network Error')

      expect(result.current.configurationStatus).toBe(
        'UNAVAILABLE',
      )
    })

    it('uses the backend error detail when available', async () => {
      getSettings.mockRejectedValue({
        response: {
          data: {
            detail: 'Metrics collector is not initialized',
          },
        },
      })

      const { result } = await renderLoadedHook()

      expect(result.current.error).toBe(
        'Metrics collector is not initialized',
      )
    })

    it('preserves previous settings during an outage', async () => {
      const { result } = await renderLoadedHook()

      const previousSettings = result.current.settings

      getSettings.mockRejectedValue(
        new Error('Network Error'),
      )

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.settings).toEqual(
        previousSettings,
      )
    })

    it('preserves the previous successful timestamp', async () => {
      const { result } = await renderLoadedHook()

      const previousTimestamp = result.current.lastUpdated

      getSettings.mockRejectedValue(
        new Error('Network Error'),
      )

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.lastUpdated).toEqual(
        previousTimestamp,
      )
    })

    it('returns false when configuration retrieval fails', async () => {
      const { result } = await renderLoadedHook()

      getSettings.mockRejectedValue(
        new Error('Network Error'),
      )

      let successful

      await act(async () => {
        successful = await result.current.refresh()
      })

      expect(successful).toBe(false)
    })

    it('recovers after the backend becomes available', async () => {
      getSettings.mockRejectedValue(
        new Error('Network Error'),
      )

      const { result } = await renderLoadedHook()

      getSettings.mockResolvedValue(createSettings())

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.configurationStatus).toBe(
        'AVAILABLE',
      )

      expect(result.current.error).toBeNull()
      expect(result.current.settings).not.toBeNull()
    })
  })

  describe('Independent statistics handling', () => {
    it('preserves configuration when database statistics fail', async () => {
      getDatabaseStatistics.mockRejectedValue(
        new Error('Database unavailable'),
      )

      const { result } = await renderLoadedHook()

      expect(result.current.configurationStatus).toBe(
        'AVAILABLE',
      )

      expect(result.current.statisticsError).toContain(
        'Database statistics unavailable',
      )
    })

    it('handles unavailable AI investigation statistics', async () => {
      getAnalysisStatistics.mockRejectedValue(
        new Error('Statistics unavailable'),
      )

      const { result } = await renderLoadedHook()

      expect(result.current.statisticsError).toContain(
        'AI investigation statistics unavailable',
      )
    })

    it('rejects negative database counts', async () => {
      getDatabaseStatistics.mockResolvedValue({
        ...createDatabaseStatistics(),
        total_incidents: -1,
      })

      const { result } = await renderLoadedHook()

      expect(result.current.databaseStatistics).toBeNull()
      expect(result.current.statisticsError).not.toBeNull()
    })

    it('rejects invalid analysis counts', async () => {
      getAnalysisStatistics.mockResolvedValue({
        total_analyses: 'invalid',
        analyzed_incidents: 1,
      })

      const { result } = await renderLoadedHook()

      expect(result.current.analysisStatistics).toBeNull()
      expect(result.current.statisticsError).not.toBeNull()
    })

    it('preserves previously retrieved database counts', async () => {
      const { result } = await renderLoadedHook()

      getDatabaseStatistics.mockRejectedValue(
        new Error('Database unavailable'),
      )

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.databaseStatistics).toEqual(
        createDatabaseStatistics(),
      )
    })

    it('clears statistics errors after recovery', async () => {
      getDatabaseStatistics.mockRejectedValue(
        new Error('Database unavailable'),
      )

      const { result } = await renderLoadedHook()

      getDatabaseStatistics.mockResolvedValue(
        createDatabaseStatistics(),
      )

      await act(async () => {
        await result.current.refresh()
      })

      expect(result.current.statisticsError).toBeNull()

      expect(result.current.databaseStatistics).toEqual(
        createDatabaseStatistics(),
      )
    })
  })
})