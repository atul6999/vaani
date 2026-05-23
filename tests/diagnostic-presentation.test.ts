import { describe, expect, it } from 'vitest'
import { presentDiagnosticResult } from '../src/shared/diagnosticPresentation'
import type { DiagnosticTestResult } from '../src/shared/openai'

function diagnostic(overrides: Partial<DiagnosticTestResult>): DiagnosticTestResult {
  return {
    id: 'openai-connection',
    label: 'OpenAI connection',
    status: 'success',
    detail: 'gpt-4o-mini-transcribe responded with 200.',
    ...overrides
  }
}

describe('diagnostic presentation', () => {
  it('turns cloud transport checks into consumer health labels', () => {
    expect(presentDiagnosticResult(diagnostic({ id: 'openai-key', label: 'OpenAI API key' }))).toMatchObject({
      label: 'Cloud account',
      detail: 'Cloud transcription is connected.'
    })
    expect(presentDiagnosticResult(diagnostic({ id: 'openai-connection' }))).toMatchObject({
      label: 'Cloud voice',
      detail: 'Vaani can reach the selected cloud voice model.',
      technicalDetail: 'gpt-4o-mini-transcribe responded with 200.'
    })
  })

  it('uses human labels for local permissions', () => {
    expect(
      presentDiagnosticResult(
        diagnostic({
          id: 'accessibility',
          label: 'Accessibility permission',
          detail: 'Accessibility access is trusted.'
        })
      )
    ).toMatchObject({
      label: 'Paste access',
      detail: 'Vaani can place text into other apps.',
      technicalDetail: 'Accessibility access is trusted.'
    })
  })
})
