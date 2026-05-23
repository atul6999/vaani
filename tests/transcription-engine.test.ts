import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TRANSCRIPTION_ENGINE_ID,
  transcribeWithEngine,
  type TranscriptionEngineId
} from '../src/main/transcription-engine'
import type { AudioTranscriptionRequest, AudioTranscriptionResult } from '../src/shared/openai'
import type { OpenAIVoiceConfig } from '../src/shared/config'

const request: AudioTranscriptionRequest = {
  audio: new ArrayBuffer(4),
  mimeType: 'audio/webm'
}

const config: OpenAIVoiceConfig = {
  key: 'key',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en'
}

describe('transcription engine', () => {
  it('defaults to the OpenAI cloud engine', () => {
    expect(DEFAULT_TRANSCRIPTION_ENGINE_ID).toBe('openai-cloud')
  })

  it('dispatches OpenAI cloud transcription through the OpenAI adapter', async () => {
    const calls: OpenAIVoiceConfig[] = []
    const result = await transcribeWithEngine({
      engineId: 'openai-cloud',
      request,
      loadOpenAIConfig: () => config,
      transcribeOpenAI: async (nextConfig): Promise<AudioTranscriptionResult> => {
        calls.push(nextConfig)
        return { transcript: 'hello from cloud' }
      }
    })

    expect(result.transcript).toBe('hello from cloud')
    expect(calls).toEqual([config])
  })

  it('returns a setup error when local Parakeet is selected without a runtime adapter', async () => {
    const engineId: TranscriptionEngineId = 'local-parakeet'

    await expect(
      transcribeWithEngine({
        engineId,
        request,
        loadOpenAIConfig: () => config,
        transcribeOpenAI: async () => ({ transcript: 'unused' })
      })
    ).rejects.toThrow('Local Parakeet runtime is not configured')
  })

  it('dispatches local Whisper transcription when a runtime adapter is configured', async () => {
    const result = await transcribeWithEngine({
      engineId: 'local-whisper',
      request,
      loadOpenAIConfig: () => config,
      transcribeOpenAI: async () => ({ transcript: 'unused' }),
      transcribeLocalWhisper: async (nextRequest) => {
        expect(nextRequest).toBe(request)
        return { transcript: 'hello from local whisper' }
      }
    })

    expect(result.transcript).toBe('hello from local whisper')
  })

  it('dispatches local Parakeet transcription when a runtime adapter is configured', async () => {
    const result = await transcribeWithEngine({
      engineId: 'local-parakeet',
      request,
      loadOpenAIConfig: () => config,
      transcribeOpenAI: async () => ({ transcript: 'unused' }),
      transcribeLocalParakeet: async (nextRequest) => {
        expect(nextRequest).toBe(request)
        return { transcript: 'hello from local parakeet' }
      }
    })

    expect(result.transcript).toBe('hello from local parakeet')
  })

  it('returns a setup error when local Whisper is selected without a runtime adapter', async () => {
    await expect(
      transcribeWithEngine({
        engineId: 'local-whisper',
        request,
        loadOpenAIConfig: () => config,
        transcribeOpenAI: async () => ({ transcript: 'unused' })
      })
    ).rejects.toThrow('Local Whisper runtime is not configured')
  })
})
