import { describe, expect, it } from 'vitest'
import {
  formatKb,
  formatUsd,
  recordCostUsd,
  tokenSecondaryText
} from '../src/renderer/history/historyFormatting'
import type { TranscriptHistoryRecord } from '../src/shared/transcriptHistory'

function record(overrides: Partial<TranscriptHistoryRecord> = {}): TranscriptHistoryRecord {
  return {
    id: 'history-1',
    createdAt: '2026-05-14T10:30:00.000Z',
    transcript: 'hello world',
    model: 'gpt-4o-mini-transcribe',
    language: 'en',
    audioByteLength: 2048,
    ...overrides
  }
}

describe('renderer history formatting', () => {
  it('formats money and byte counts for history summaries', () => {
    expect(formatUsd(undefined)).toBe('Not tracked')
    expect(formatUsd(0.0004)).toBe('$0.000400')
    expect(formatKb(2048)).toBe('2.0 KB')
  })

  it('prefers persisted cost before deriving model pricing', () => {
    expect(recordCostUsd(record({ estimatedCostUsd: 0.25 }))).toBe(0.25)
  })

  it('formats token, usage duration, and recorded duration secondary text', () => {
    expect(
      tokenSecondaryText(
        record({ usage: { type: 'tokens', input_tokens: 1000, output_tokens: 25 } })
      )
    ).toBe('1,000 in · 25 out')
    expect(tokenSecondaryText(record({ usage: { type: 'duration', seconds: 14 } }))).toBe(
      '14 seconds'
    )
    expect(tokenSecondaryText(record({ audioDurationSeconds: 8.42 }))).toBe('8.4 seconds audio')
    expect(tokenSecondaryText(record())).toBe('Usage not tracked')
  })
})
