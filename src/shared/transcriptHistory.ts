import type { OpenAITranscriptionUsage } from './openai'
import { totalTokensFromUsage } from './transcriptionCost'

export interface TranscriptHistoryRecord {
  id: string
  createdAt: string
  transcript: string
  model: string
  language: string
  audioByteLength: number
  audioDurationSeconds?: number
  usage?: OpenAITranscriptionUsage
  estimatedCostUsd?: number
}

export interface TranscriptHistoryInput {
  transcript: string
  model: string
  language: string
  audioByteLength: number
  audioDurationSeconds?: number
  usage?: OpenAITranscriptionUsage
  estimatedCostUsd?: number
}

export function sortTranscriptHistory(
  records: TranscriptHistoryRecord[]
): TranscriptHistoryRecord[] {
  return [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function filterTranscriptHistory(
  records: TranscriptHistoryRecord[],
  query: string
): TranscriptHistoryRecord[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return records

  return records.filter((record) =>
    [record.transcript, record.model, record.language, record.createdAt]
      .join(' ')
      .toLowerCase()
      .includes(normalized)
  )
}

export function summarizeTranscriptHistory(records: TranscriptHistoryRecord[]): {
  count: number
  tokens: number
  costUsd: number
  audioBytes: number
} {
  return records.reduce(
    (summary, record) => {
      summary.count += 1
      summary.tokens += totalTokensFromUsage(record.usage) ?? 0
      summary.costUsd += record.estimatedCostUsd ?? 0
      summary.audioBytes += record.audioByteLength
      return summary
    },
    { count: 0, tokens: 0, costUsd: 0, audioBytes: 0 }
  )
}
