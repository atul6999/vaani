import { describe, expect, it } from 'vitest'
import { transcribeCurrentDictation } from '../src/main/transcription-session'
import { transcribeWithEngine } from '../src/main/transcription-engine'
import type { OpenAISettings, OpenAIVoiceConfig } from '../src/shared/config'
import {
  DEFAULT_DICTATION_MODE,
  type DictationMode
} from '../src/shared/dictationModes'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult
} from '../src/shared/openai'
import type { TranscriptHistoryInput, TranscriptHistoryRecord } from '../src/shared/transcriptHistory'
import type { VocabularySettings } from '../src/shared/vocabulary'

const request: AudioTranscriptionRequest = {
  audio: new ArrayBuffer(12),
  mimeType: 'audio/wav',
  audioDurationSeconds: 1.25
}

const settings: OpenAISettings = {
  apiKeyConfigured: true,
  apiKeyStorage: 'safeStorage',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en',
  transcriptionInputCostPerMillionTokens: 2,
  transcriptionOutputCostPerMillionTokens: 10,
  transcriptionCostPerMinute: 0
}

const config: OpenAIVoiceConfig = {
  key: 'secret',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en'
}

const vocabulary: VocabularySettings = {
  rules: [{ id: 'company', phrase: 'make my trip', replacement: 'MakeMyTrip', enabled: true }],
  snippets: []
}

function historyRecord(input: TranscriptHistoryInput): TranscriptHistoryRecord {
  return {
    id: 'history-1',
    createdAt: '2026-05-14T10:00:00.000Z',
    ...input
  }
}

describe('transcribeCurrentDictation', () => {
  it('transcribes cloud audio, applies vocabulary, writes history, and returns log details', async () => {
    const historyInputs: TranscriptHistoryInput[] = []
    const openAiConfigs: OpenAIVoiceConfig[] = []

    const result = await transcribeCurrentDictation(request, {
      userDataPath: '/tmp/voice-user-data',
      resourcesPath: '/app/resources',
      env: {},
      getOpenAISettings: () => settings,
      getDictationModes: () => [DEFAULT_DICTATION_MODE],
      getVocabularySettings: () => vocabulary,
      loadOpenAIConfig: () => config,
      transcriptHistoryPath: () => '/tmp/voice-user-data/transcripts.json',
      appendTranscriptHistoryRecord: (_path, input) => {
        historyInputs.push(input)
        return historyRecord(input)
      },
      transcribeWithEngine,
      transcribeOpenAI: async (nextConfig): Promise<AudioTranscriptionResult> => {
        openAiConfigs.push(nextConfig)
        return {
          transcript: 'hello make my trip',
          usage: { type: 'tokens', input_tokens: 100, output_tokens: 20, total_tokens: 120 }
        }
      },
      transcribeLocalWhisper: async () => ({ transcript: 'unused local whisper' }),
      transcribeLocalParakeet: async () => ({ transcript: 'unused local parakeet' })
    })

    expect(openAiConfigs).toEqual([config])
    expect(historyInputs).toEqual([
      {
        transcript: 'hello MakeMyTrip',
        model: 'gpt-4o-mini-transcribe',
        language: 'en',
        audioByteLength: 12,
        audioDurationSeconds: 1.25,
        usage: { type: 'tokens', input_tokens: 100, output_tokens: 20, total_tokens: 120 },
        estimatedCostUsd: 0.0004
      }
    ])
    expect(result.response.transcript).toBe('hello MakeMyTrip')
    expect(result.response.historyRecord?.id).toBe('history-1')
    expect(result.logDetails).toMatchObject({
      transcriptLength: 16,
      rawTranscriptLength: 18,
      vocabularyRuleCount: 1,
      snippetCount: 0,
      model: 'gpt-4o-mini-transcribe',
      modeId: 'default',
      engineId: 'openai-cloud',
      historyId: 'history-1',
      totalTokens: 120,
      estimatedCostUsd: 0.0004,
      audioDurationSeconds: 1.25
    })
  })

  it('routes local Whisper audio through resolved runtime paths', async () => {
    const whisperMode: DictationMode = {
      ...DEFAULT_DICTATION_MODE,
      voiceModelId: 'whisper-tiny-en-q5_1',
      language: 'hi'
    }
    const resolvedPathInputs: unknown[] = []
    const whisperOptions: unknown[] = []

    const result = await transcribeCurrentDictation(request, {
      userDataPath: '/tmp/voice-user-data',
      resourcesPath: '/app/resources',
      env: { WHISPER_CPP_BINARY_PATH: '/custom/whisper' },
      getOpenAISettings: () => settings,
      getDictationModes: () => [whisperMode],
      getVocabularySettings: () => ({ rules: [], snippets: [] }),
      loadOpenAIConfig: () => config,
      transcriptHistoryPath: () => '/tmp/voice-user-data/transcripts.json',
      appendTranscriptHistoryRecord: (_path, input) => historyRecord(input),
      transcribeWithEngine,
      transcribeOpenAI: async () => ({ transcript: 'unused cloud' }),
      resolveLocalWhisperRuntimePaths: (input) => {
        resolvedPathInputs.push(input)
        return { binaryPath: '/custom/whisper', modelPath: '/models/tiny.bin' }
      },
      transcribeLocalWhisper: async (_nextRequest, options) => {
        whisperOptions.push(options)
        return { transcript: 'local transcript' }
      },
      transcribeLocalParakeet: async () => ({ transcript: 'unused parakeet' })
    })

    expect(resolvedPathInputs).toHaveLength(1)
    expect(whisperOptions).toEqual([
      {
        binaryPath: '/custom/whisper',
        modelPath: '/models/tiny.bin',
        workDir: '/tmp/voice-user-data/transcription-work',
        language: 'hi'
      }
    ])
    expect(result.response.transcript).toBe('local transcript')
    expect(result.logDetails).toMatchObject({
      model: 'whisper-tiny-en-q5_1',
      engineId: 'local-whisper'
    })
  })
})
