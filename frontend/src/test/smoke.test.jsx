import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

describe('Frontend testing environment', () => {

  it('executes JavaScript assertions', () => {
    expect(2 + 2).toBe(4)
  })

  it('renders React components', () => {
    render(<h1>DevOps Copilot AI</h1>)

    expect(
      screen.getByRole('heading', {
        name: 'DevOps Copilot AI',
      })
    ).toBeInTheDocument()
  })

  it('supports DOM assertions', () => {
    render(<button disabled>Generate Analysis</button>)

    expect(
      screen.getByRole('button', {
        name: 'Generate Analysis',
      })
    ).toBeDisabled()
  })

})