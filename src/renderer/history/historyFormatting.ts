import {
  calculateTranscriptionCostUsd,
  durationSecondsFromUsage,
  inputTokensFromUsage,
  outputTokensFromUsage,
  transcriptionPricingForModel
} from '../../shared/transcriptionCost'
import type { TranscriptHistoryRecord } from '../../shared/transcriptHistory'

export function formatUsd(value: number | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Not tracked'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value < 0.01 ? 6 : 2,
    maximumFractionDigits: value < 0.01 ? 6 : 4
  }).format(value)
}

export function formatKb(byteLength: number): string {
  return `${(byteLength / 1024).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} KB`
}

export function recordCostUsd(record: TranscriptHistoryRecord): number | undefined {
  if (typeof record.estimatedCostUsd === 'number') return record.estimatedCostUsd
  return calculateTranscriptionCostUsd(record.usage, transcriptionPricingForModel(record.model))
}

export function tokenSecondaryText(record: TranscriptHistoryRecord): string {
  const inputTokens = inputTokensFromUsage(record.usage)
  const outputTokens = outputTokensFromUsage(record.usage)
  const durationSeconds = durationSecondsFromUsage(record.usage)
  const recordedDurationSeconds = record.audioDurationSeconds

  if (typeof inputTokens === 'number' || typeof outputTokens === 'number') {
    return `${(inputTokens ?? 0).toLocaleString()} in · ${(outputTokens ?? 0).toLocaleString()} out`
  }
  if (typeof durationSeconds === 'number') {
    return `${durationSeconds.toLocaleString()} seconds`
  }
  if (typeof recordedDurationSeconds === 'number') {
    return `${recordedDurationSeconds.toLocaleString(undefined, {
      maximumFractionDigits: 1
    })} seconds audio`
  }
  return 'Usage not tracked'
}
