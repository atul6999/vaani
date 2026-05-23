import type { OpenAIVoiceConfig } from '../shared/config'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult
} from '../shared/openai'

export type TranscriptionEngineId = 'openai-cloud' | 'local-whisper' | 'local-parakeet'

export const DEFAULT_TRANSCRIPTION_ENGINE_ID: TranscriptionEngineId = 'openai-cloud'

export interface TranscribeWithEngineOptions {
  engineId: TranscriptionEngineId
  request: AudioTranscriptionRequest
  loadOpenAIConfig: () => OpenAIVoiceConfig
  transcribeOpenAI: (
    config: OpenAIVoiceConfig,
    request: AudioTranscriptionRequest
  ) => Promise<AudioTranscriptionResult>
  transcribeLocalWhisper?: (
    request: AudioTranscriptionRequest
  ) => Promise<AudioTranscriptionResult>
  transcribeLocalParakeet?: (
    request: AudioTranscriptionRequest
  ) => Promise<AudioTranscriptionResult>
}

export async function transcribeWithEngine({
  engineId,
  request,
  loadOpenAIConfig,
  transcribeOpenAI,
  transcribeLocalWhisper,
  transcribeLocalParakeet
}: TranscribeWithEngineOptions): Promise<AudioTranscriptionResult> {
  if (engineId === 'openai-cloud') {
    return transcribeOpenAI(loadOpenAIConfig(), request)
  }

  if (engineId === 'local-whisper') {
    if (!transcribeLocalWhisper) {
      throw new Error('Local Whisper runtime is not configured')
    }
    return transcribeLocalWhisper(request)
  }

  if (engineId === 'local-parakeet') {
    if (!transcribeLocalParakeet) {
      throw new Error('Local Parakeet runtime is not configured')
    }
    return transcribeLocalParakeet(request)
  }

  throw new Error(`Unknown transcription engine: ${engineId}`)
}
