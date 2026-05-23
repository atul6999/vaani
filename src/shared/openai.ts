import type { TranscriptHistoryRecord } from './transcriptHistory'

export interface OpenAIConnectionTestResult {
  ok: boolean
  baseUrl?: string
  realtimeModel?: string
  transcriptionModel?: string
  status?: number
  statusText?: string
  error?: string
  hint?: string
  elapsedMs: number
}

export interface OpenAIModelSummary {
  id: string
  created?: number
  ownedBy?: string
  isTranscription: boolean
}

export interface OpenAIModelListResult {
  ok: boolean
  models: OpenAIModelSummary[]
  transcriptionModels: OpenAIModelSummary[]
  status?: number
  statusText?: string
  error?: string
  hint?: string
  elapsedMs: number
}

export interface DiagnosticTestResult {
  id: string
  label: string
  status: 'success' | 'failed'
  detail: string
  hint?: string
}

export interface AudioTranscriptionRequest {
  audio: ArrayBuffer
  mimeType: string
  audioDurationSeconds?: number
}

export type OpenAITranscriptionUsage =
  | {
      type: 'tokens'
      input_tokens?: number
      input_token_details?: {
        audio_tokens?: number
        text_tokens?: number
      }
      output_tokens?: number
      total_tokens?: number
    }
  | {
      type: 'duration'
      seconds?: number
    }

export interface AudioTranscriptionResult {
  transcript: string
  usage?: OpenAITranscriptionUsage
  historyRecord?: TranscriptHistoryRecord
}
