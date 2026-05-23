import type { SetupStatus } from './ipc'
import { durationSecondsFromUsage } from './transcriptionCost'
import type { TranscriptHistoryRecord } from './transcriptHistory'

export interface DashboardChecklistItem {
  id: 'api-key' | 'microphone' | 'accessibility' | 'first-dictation'
  label: string
  detail: string
  complete: boolean
}

export interface DashboardStat {
  label: string
  value: string
}

export interface HomeDashboard {
  ready: boolean
  checklist: DashboardChecklistItem[]
  stats: DashboardStat[]
}

interface HomeDashboardInput {
  status: SetupStatus | null
  history: TranscriptHistoryRecord[]
  now?: Date
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const BASELINE_TYPING_WPM = 40
const WAV_HEADER_BYTES = 44
const PCM16_BYTES_PER_SAMPLE = 2
const DEFAULT_LOCAL_SAMPLE_RATE = 48_000

function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
}

function formatInteger(value: number): string {
  return Math.round(value).toLocaleString()
}

function formatSavedMinutes(minutes: number): string {
  if (minutes > 0 && minutes < 1) return '<1 min'
  return `${Math.round(minutes).toLocaleString()} min`
}

function estimatedLocalWavDurationSeconds(record: TranscriptHistoryRecord): number | undefined {
  if (!record.model.toLowerCase().includes('parakeet')) return undefined
  if (record.audioByteLength <= WAV_HEADER_BYTES) return undefined

  return (record.audioByteLength - WAV_HEADER_BYTES) / PCM16_BYTES_PER_SAMPLE / DEFAULT_LOCAL_SAMPLE_RATE
}

function audioDurationSecondsForRecord(record: TranscriptHistoryRecord): number | undefined {
  const usageSeconds = durationSecondsFromUsage(record.usage)
  if (typeof usageSeconds === 'number' && usageSeconds > 0) return usageSeconds
  if (typeof record.audioDurationSeconds === 'number' && record.audioDurationSeconds > 0) {
    return record.audioDurationSeconds
  }
  return estimatedLocalWavDurationSeconds(record)
}

function averageWordsPerMinute(records: TranscriptHistoryRecord[]): number {
  const totals = records.reduce(
    (next, record) => {
      const seconds = audioDurationSecondsForRecord(record)
      if (typeof seconds !== 'number' || seconds <= 0) return next
      next.words += wordCount(record.transcript)
      next.seconds += seconds
      return next
    },
    { words: 0, seconds: 0 }
  )

  if (totals.seconds <= 0) return 0
  return (totals.words / totals.seconds) * 60
}

function wordsThisWeek(records: TranscriptHistoryRecord[], now: Date): number {
  const cutoff = now.getTime() - WEEK_MS
  return records.reduce((total, record) => {
    const createdAt = new Date(record.createdAt).getTime()
    if (!Number.isFinite(createdAt) || createdAt < cutoff) return total
    return total + wordCount(record.transcript)
  }, 0)
}

export function createHomeDashboard({
  status,
  history,
  now = new Date()
}: HomeDashboardInput): HomeDashboard {
  const hasApiKey = Boolean(status?.openAISettings.apiKeyConfigured)
  const hasMicrophone = status?.microphoneStatus === 'granted'
  const hasAccessibility = Boolean(status?.accessibilityTrusted)
  const hasFirstDictation = history.length > 0
  const totalWords = history.reduce((total, record) => total + wordCount(record.transcript), 0)

  return {
    ready: hasApiKey && hasMicrophone && hasAccessibility,
    checklist: [
      {
        id: 'api-key',
        label: 'Voice connected',
        detail: 'Your voice model is ready when you are.',
        complete: hasApiKey
      },
      {
        id: 'microphone',
        label: 'Microphone ready',
        detail: 'Vaani can listen while dictation is active.',
        complete: hasMicrophone
      },
      {
        id: 'accessibility',
        label: 'Paste access ready',
        detail: 'Finished text can be placed into the app you were using.',
        complete: hasAccessibility
      },
      {
        id: 'first-dictation',
        label: 'First dictation complete',
        detail: 'Your shortcut is ready for everyday writing.',
        complete: hasFirstDictation
      }
    ],
    stats: [
      {
        label: 'Average speed',
        value: `${formatInteger(averageWordsPerMinute(history))} WPM`
      },
      {
        label: 'Words captured',
        value: formatInteger(wordsThisWeek(history, now))
      },
      {
        label: 'Saved prompts',
        value: formatInteger(history.length)
      },
      {
        label: 'Time saved',
        value: formatSavedMinutes(totalWords / BASELINE_TYPING_WPM)
      }
    ]
  }
}
