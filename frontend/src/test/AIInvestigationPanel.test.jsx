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
} from '@testing-library/react'

import AIInvestigationPanel from '../components/AIInvestigationPanel'
import useAIAnalysis from '../hooks/useAIAnalysis'


// ==========================================
// MOCK AI ANALYSIS HOOK
// ==========================================

vi.mock('../hooks/useAIAnalysis', () => ({
  default: vi.fn(),
}))


// ==========================================
// MOCK CHILD COMPONENTS
// ==========================================

vi.mock('../components/AnalysisHistory', () => ({
  default: ({
    analyses,
    loading,
    error,
    selectedAnalysisId,
    onSelectAnalysis,
    onRefresh,
  }) => (
    <section aria-label="Mock analysis history">

      <span data-testid="history-count">
        {analyses.length}
      </span>

      <span data-testid="history-loading">
        {String(loading)}
      </span>

      <span data-testid="history-error">
        {error || 'No error'}
      </span>

      <span data-testid="selected-analysis-id">
        {selectedAnalysisId || 'None'}
      </span>

      <button
        type="button"
        disabled={!onRefresh}
        onClick={onRefresh}
      >
        Refresh History
      </button>

      {analyses.map((report) => (
        <button
          key={report.analysis_id}
          type="button"
          onClick={() => onSelectAnalysis(report)}
        >
          Select {report.analysis_id}
        </button>
      ))}

    </section>
  ),
}))

vi.mock('../components/AIAnalysisReport', () => ({
  default: ({ report }) => (
    <section aria-label="Mock AI report">
      <span data-testid="displayed-report-id">
        {report.analysis_id}
      </span>
    </section>
  ),
}))


// ==========================================
// MOCK INVESTIGATION DATA
// ==========================================

const INCIDENT_ID = 'INC-TEST-001'

const latestReport = {
  analysis_id: 'ANA-TEST-002',
  incident_id: INCIDENT_ID,
  priority: 'HIGH',
}

const olderReport = {
  analysis_id: 'ANA-TEST-001',
  incident_id: INCIDENT_ID,
  priority: 'MEDIUM',
}

const reports = [
  latestReport,
  olderReport,
]

let hookState
let confirmMock


// ==========================================
// TEST SETUP
// ==========================================

beforeEach(() => {
  hookState = {
    history: reports,
    selectedReport: latestReport,
    selectedAnalysisId: latestReport.analysis_id,

    loading: false,
    generating: false,

    error: null,
    generationError: null,
    successMessage: null,

    refreshHistory: vi.fn().mockResolvedValue(true),
    selectAnalysis: vi.fn(),
    runAnalysis: vi.fn().mockResolvedValue(undefined),
    clearMessages: vi.fn(),
  }

  useAIAnalysis.mockReset()
  useAIAnalysis.mockReturnValue(hookState)

  confirmMock = vi
    .spyOn(window, 'confirm')
    .mockReturnValue(false)
})


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function renderPanel(overrides = {}) {
  useAIAnalysis.mockReturnValue({
    ...hookState,
    ...overrides,
  })

  return render(
    <AIInvestigationPanel incidentId={INCIDENT_ID} />
  )
}

function getGenerateButton() {
  return screen.getByRole('button', {
    name: 'Generate AI Analysis',
  })
}


// ==========================================
// COMPONENT RENDERING
// ==========================================

describe('AIInvestigationPanel rendering', () => {

  it('renders nothing without a selected incident', () => {
    const { container } = render(
      <AIInvestigationPanel incidentId={null} />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('passes the selected incident ID to the hook', () => {
    renderPanel()

    expect(useAIAnalysis).toHaveBeenCalledWith(
      INCIDENT_ID
    )
  })

  it('renders the AI investigation heading', () => {
    renderPanel()

    expect(
      screen.getByRole('heading', {
        name: 'AI-Powered Investigation',
      })
    ).toBeInTheDocument()

    expect(
      getGenerateButton()
    ).toBeEnabled()
  })

  it('displays the investigation method and saved report count', () => {
    renderPanel()

    expect(
      screen.getByText('Evidence-Based AI')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Saved Investigations')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Saved Investigations')
        .nextElementSibling
    ).toHaveTextContent('2')

    expect(
      screen.getByText('Human Approval Required')
    ).toBeInTheDocument()
  })

  it('displays the AI usage information notice', () => {
    renderPanel()

    expect(
      screen.getByText(
        /Viewing saved investigations does not trigger/i
      )
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /AI recommendations should be verified before use/i
      )
    ).toBeInTheDocument()
  })

})


// ==========================================
// CONFIRMATION AND PRIVACY PROTECTION
// ==========================================

describe('AIInvestigationPanel confirmation', () => {

  it('requests confirmation before generating AI analysis', () => {
    renderPanel()

    fireEvent.click(getGenerateButton())

    expect(confirmMock).toHaveBeenCalledTimes(1)

    expect(confirmMock).toHaveBeenCalledWith(
      expect.stringContaining(
        'Generate a new AI investigation?'
      )
    )
  })

  it('discloses the information sent to Gemini AI', () => {
    renderPanel()

    fireEvent.click(getGenerateButton())

    const confirmationMessage =
      confirmMock.mock.calls[0][0]

    expect(confirmationMessage).toContain(
      'System metrics'
    )

    expect(confirmationMessage).toContain(
      'incident information'
    )

    expect(confirmationMessage).toContain(
      'process names'
    )

    expect(confirmationMessage).toContain(
      'process IDs'
    )

    expect(confirmationMessage).toContain(
      'evidence metadata'
    )

    expect(confirmationMessage).toContain(
      'Gemini AI'
    )
  })

  it('discloses potential API charges and remediation restrictions', () => {
    renderPanel()

    fireEvent.click(getGenerateButton())

    const confirmationMessage =
      confirmMock.mock.calls[0][0]

    expect(confirmationMessage).toContain(
      'Gemini API quota or incur charges'
    )

    expect(confirmationMessage).toContain(
      'No remediation commands will be executed automatically.'
    )
  })

  it('does not generate AI analysis when confirmation is cancelled', () => {
    confirmMock.mockReturnValue(false)

    renderPanel()

    fireEvent.click(getGenerateButton())

    expect(confirmMock).toHaveBeenCalledTimes(1)

    expect(
      hookState.runAnalysis
    ).not.toHaveBeenCalled()
  })

  it('generates AI analysis after explicit confirmation', () => {
    confirmMock.mockReturnValue(true)

    renderPanel()

    fireEvent.click(getGenerateButton())

    expect(confirmMock).toHaveBeenCalledTimes(1)

    expect(
      hookState.runAnalysis
    ).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// LOADING AND GENERATION STATES
// ==========================================

describe('AIInvestigationPanel loading states', () => {

  it('disables generation while history is loading', () => {
    renderPanel({
      loading: true,
    })

    expect(
      getGenerateButton()
    ).toBeDisabled()

    fireEvent.click(getGenerateButton())

    expect(confirmMock).not.toHaveBeenCalled()

    expect(
      hookState.runAnalysis
    ).not.toHaveBeenCalled()

    expect(
      screen.getByText('Saved Investigations')
        .nextElementSibling
    ).toHaveTextContent('--')
  })

  it('disables generation during an existing AI request', () => {
    renderPanel({
      generating: true,
    })

    const button = screen.getByRole('button', {
      name: 'Generating Analysis...',
    })

    expect(button).toBeDisabled()

    fireEvent.click(button)

    expect(confirmMock).not.toHaveBeenCalled()

    expect(
      hookState.runAnalysis
    ).not.toHaveBeenCalled()
  })

  it('displays the investigation progress message', () => {
    renderPanel({
      generating: true,
    })

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'AI investigation in progress'
    )

    expect(
      screen.getByText(
        /The backend is collecting evidence/i
      )
    ).toBeInTheDocument()
  })

  it('disables history refresh during AI generation', () => {
    renderPanel({
      generating: true,
    })

    const refreshButton = screen.getByRole(
      'button',
      {
        name: 'Refresh History',
      }
    )

    expect(refreshButton).toBeDisabled()

    fireEvent.click(refreshButton)

    expect(
      hookState.refreshHistory
    ).not.toHaveBeenCalled()
  })

})


// ==========================================
// FEEDBACK MESSAGE MANAGEMENT
// ==========================================

describe('AIInvestigationPanel feedback', () => {

  it('displays AI generation errors', () => {
    renderPanel({
      generationError: 'AI service unavailable',
    })

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(
      'AI Analysis Failed'
    )

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(
      'AI service unavailable'
    )
  })

  it('calls the clear message handler when an error is dismissed', () => {
    renderPanel({
      generationError: 'Generation failed',
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Dismiss error',
      })
    )

    expect(
      hookState.clearMessages
    ).toHaveBeenCalledTimes(1)
  })

  it('displays the successful generation message', () => {
    renderPanel({
      successMessage:
        'AI analysis generated and saved successfully.',
    })

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'AI analysis generated and saved successfully.'
    )
  })

  it('calls the clear message handler when success is dismissed', () => {
    renderPanel({
      successMessage: 'Analysis completed',
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Dismiss success message',
      })
    )

    expect(
      hookState.clearMessages
    ).toHaveBeenCalledTimes(1)
  })

})


// ==========================================
// CHILD COMPONENT INTEGRATION
// ==========================================

describe('AIInvestigationPanel integration', () => {

  it('passes history data and callbacks to the history component', () => {
    renderPanel({
      error: 'History temporarily unavailable',
    })

    expect(
      screen.getByTestId('history-count')
    ).toHaveTextContent('2')

    expect(
      screen.getByTestId('history-loading')
    ).toHaveTextContent('false')

    expect(
      screen.getByTestId('history-error')
    ).toHaveTextContent(
      'History temporarily unavailable'
    )

    expect(
      screen.getByTestId('selected-analysis-id')
    ).toHaveTextContent(
      latestReport.analysis_id
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh History',
      })
    )

    expect(
      hookState.refreshHistory
    ).toHaveBeenCalledTimes(1)

    fireEvent.click(
      screen.getByRole('button', {
        name: `Select ${olderReport.analysis_id}`,
      })
    )

    expect(
      hookState.selectAnalysis
    ).toHaveBeenCalledWith(olderReport)

    expect(
      hookState.runAnalysis
    ).not.toHaveBeenCalled()

    expect(confirmMock).not.toHaveBeenCalled()
  })

  it('renders the selected report and hides it when no report is selected', () => {
    const { rerender } = renderPanel()

    expect(
      screen.getByTestId('displayed-report-id')
    ).toHaveTextContent(
      latestReport.analysis_id
    )

    useAIAnalysis.mockReturnValue({
      ...hookState,
      selectedReport: null,
      selectedAnalysisId: null,
    })

    rerender(
      <AIInvestigationPanel
        incidentId={INCIDENT_ID}
      />
    )

    expect(
      screen.queryByTestId('displayed-report-id')
    ).not.toBeInTheDocument()
  })

})