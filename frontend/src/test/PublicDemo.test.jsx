import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('Public demo configuration', () => {
  it('enables public demo mode when configured', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { PUBLIC_DEMO_MODE } = await import('../config/demo')

    expect(PUBLIC_DEMO_MODE).toBe(true)
  })

  it('disables public demo mode in local mode', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'false')
    vi.resetModules()

    const { PUBLIC_DEMO_MODE } = await import('../config/demo')

    expect(PUBLIC_DEMO_MODE).toBe(false)
  })
})

describe('Public demo banner', () => {
  it('displays the public demo banner', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { default: PublicDemoBanner } =
      await import('../components/PublicDemoBanner')

    render(<PublicDemoBanner />)

    expect(screen.getByText('Public Demo')).toBeInTheDocument()
  })

  it('displays the read-only demonstration notice', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { default: PublicDemoBanner } =
      await import('../components/PublicDemoBanner')

    render(<PublicDemoBanner />)

    expect(
      screen.getByText('Read-only portfolio demonstration')
    ).toBeInTheDocument()
  })

  it('discloses simulated infrastructure data', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { default: PublicDemoBanner } =
      await import('../components/PublicDemoBanner')

    render(<PublicDemoBanner />)

    expect(
      screen.getByText(/investigation reports are simulated/i)
    ).toBeInTheDocument()
  })

  it('hides the banner in local mode', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'false')
    vi.resetModules()

    const { default: PublicDemoBanner } =
      await import('../components/PublicDemoBanner')

    const { container } = render(<PublicDemoBanner />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Public demo API restrictions', () => {
  it('blocks manual metric collection', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { collectMetrics } = await import('../services/api')

    await expect(collectMetrics()).rejects.toThrow(
      'This operation is unavailable in public demo mode.'
    )
  })

  it('blocks incident detection', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { detectIncidents } = await import('../services/api')

    await expect(detectIncidents()).rejects.toThrow(
      'This operation is unavailable in public demo mode.'
    )
  })

  it('blocks Gemini AI generation', async () => {
    vi.stubEnv('VITE_PUBLIC_DEMO_MODE', 'true')
    vi.resetModules()

    const { generateIncidentAnalysis } =
      await import('../services/api')

    await expect(
      generateIncidentAnalysis('INC-DEMO-001')
    ).rejects.toThrow(
      'This operation is unavailable in public demo mode.'
    )
  })
})
