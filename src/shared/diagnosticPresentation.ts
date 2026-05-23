import type { DiagnosticTestResult } from './openai'

export interface PresentedDiagnosticTestResult extends DiagnosticTestResult {
  technicalDetail?: string
}

export function presentDiagnosticResult(
  result: DiagnosticTestResult
): PresentedDiagnosticTestResult {
  switch (result.id) {
    case 'openai-key':
      return {
        ...result,
        label: 'Cloud account',
        detail:
          result.status === 'success'
            ? 'Cloud transcription is connected.'
            : 'Add a cloud key to use online voice models.'
      }
    case 'openai-connection':
      return {
        ...result,
        label: 'Cloud voice',
        detail:
          result.status === 'success'
            ? 'Vaani can reach the selected cloud voice model.'
            : 'Vaani could not reach the cloud voice service.',
        technicalDetail: result.detail
      }
    case 'openai-models':
      return {
        ...result,
        label: 'Voice model list',
        detail:
          result.status === 'success'
            ? 'Available cloud voice models loaded.'
            : 'Vaani could not load cloud voice models.',
        technicalDetail: result.detail
      }
    case 'transcription-model':
      return {
        ...result,
        label: 'Selected voice model',
        detail:
          result.status === 'success'
            ? `${result.detail} is ready.`
            : 'Choose an available voice model.',
        hint: result.status === 'success' ? undefined : 'Open Settings, refresh models, and choose a voice model.'
      }
    case 'microphone':
      return {
        ...result,
        label: 'Microphone',
        detail:
          result.status === 'success'
            ? 'Vaani can record audio.'
            : 'Microphone access needs permission.',
        technicalDetail: result.detail
      }
    case 'accessibility':
      return {
        ...result,
        label: 'Paste access',
        detail:
          result.status === 'success'
            ? 'Vaani can place text into other apps.'
            : 'Paste access needs permission.',
        technicalDetail: result.detail,
        hint: result.status === 'success' ? undefined : 'Allow paste access from Mac permissions.'
      }
    default:
      return result
  }
}

export function presentDiagnosticResults(
  results: DiagnosticTestResult[]
): PresentedDiagnosticTestResult[] {
  return results.map(presentDiagnosticResult)
}
