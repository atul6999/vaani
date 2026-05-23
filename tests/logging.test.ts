import { describe, expect, test } from 'vitest'
import { formatLogLine, sanitizeLogPayload } from '../src/shared/logging'

describe('sanitizeLogPayload', () => {
  test('redacts secret-looking keys', () => {
    expect(
      sanitizeLogPayload({
        key: 'secret-value',
        speechKey: 'another-secret',
        hasKey: true,
        transcriptionModel: 'gpt-4o-mini-transcribe',
        region: 'us-east'
      })
    ).toEqual({
      key: '[redacted]',
      speechKey: '[redacted]',
      hasKey: true,
      transcriptionModel: 'gpt-4o-mini-transcribe',
      region: 'us-east'
    })
  })

  test('keeps transcript metadata without storing dictated text', () => {
    expect(
      sanitizeLogPayload({
        transcriptText: 'paste this private sentence',
        transcriptLength: 28
      })
    ).toEqual({
      transcriptText: '[redacted]',
      transcriptLength: 28
    })
  })
})

describe('formatLogLine', () => {
  test('formats a safe single-line timeline event', () => {
    expect(
      formatLogLine({
        timestamp: '2026-05-11T11:11:00.000Z',
        level: 'info',
        source: 'renderer',
        event: 'transcription.result',
        details: { textLength: 12, key: 'secret' }
      })
    ).toBe(
      '2026-05-11T11:11:00.000Z INFO renderer transcription.result {"textLength":12,"key":"[redacted]"}'
    )
  })
})
