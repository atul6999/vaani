import { join } from 'node:path'
import type { OpenAIVoiceConfig, OpenAISettings } from '../shared/config'
import type { DictationMode } from '../shared/dictationModes'
import type { LogPayload } from '../shared/logging'
import { runtimeSelectionForMode } from '../shared/modeRuntime'
import { modelDownloadArtifacts } from '../shared/modelCatalog'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult
} from '../shared/openai'
import type { TranscriptHistoryInput, TranscriptHistoryRecord } from '../shared/transcriptHistory'
import {
  calculateTranscriptionCostUsd,
  totalTokensFromUsage
} from '../shared/transcriptionCost'
import type { VocabularySettings } from '../shared/vocabulary'
import { applyVocabulary } from '../shared/vocabulary'
import type { resolveLocalWhisperRuntimePaths, transcribeWithLocalWhisper } from './local-whisper-runtime'
import type { transcribeWithLocalParakeet } from './local-parakeet-runtime'
import type { transcribeWithOpenAI } from './openai-transcription'
import {
  DEFAULT_TRANSCRIPTION_ENGINE_ID,
  type TranscribeWithEngineOptions
} from './transcription-engine'

interface TranscriptionSessionDeps {
  userDataPath: string
  resourcesPath: string
  env: Record<string, string | undefined>
  getOpenAISettings(): OpenAISettings
  getDictationModes(): DictationMode[]
  getVocabularySettings(): VocabularySettings
  loadOpenAIConfig(): OpenAIVoiceConfig
  transcriptHistoryPath(): string
  appendTranscriptHistoryRecord(
    path: string,
    input: TranscriptHistoryInput
  ): TranscriptHistoryRecord
  transcribeWithEngine(options: TranscribeWithEngineOptions): Promise<AudioTranscriptionResult>
  transcribeOpenAI: typeof transcribeWithOpenAI
  resolveLocalWhisperRuntimePaths?: typeof resolveLocalWhisperRuntimePaths
  transcribeLocalWhisper: typeof transcribeWithLocalWhisper
  transcribeLocalParakeet: typeof transcribeWithLocalParakeet
}

export interface TranscriptionSessionResult {
  response: AudioTranscriptionResult
  logDetails: LogPayload
}

export async function transcribeCurrentDictation(
  request: AudioTranscriptionRequest,
  deps: TranscriptionSessionDeps
): Promise<TranscriptionSessionResult> {
  const settings = deps.getOpenAISettings()
  const mode = deps.getDictationModes()[0]
  const runtime = runtimeSelectionForMode(mode)
  const config = runtime.engineId === 'openai-cloud'
    ? {
        ...deps.loadOpenAIConfig(),
        transcriptionModel: runtime.transcriptionModel ?? settings.transcriptionModel,
        language: runtime.language
      }
    : undefined
  const result = await deps.transcribeWithEngine({
    engineId: runtime.engineId ?? DEFAULT_TRANSCRIPTION_ENGINE_ID,
    request,
    loadOpenAIConfig: () => config ?? deps.loadOpenAIConfig(),
    transcribeOpenAI: deps.transcribeOpenAI,
    transcribeLocalWhisper: (nextRequest) => {
      const paths = (deps.resolveLocalWhisperRuntimePaths ?? defaultResolveLocalWhisperRuntimePaths)({
        userDataPath: deps.userDataPath,
        modelId: mode.voiceModelId,
        artifacts: modelDownloadArtifacts(mode.voiceModelId),
        resourcesPath: deps.resourcesPath,
        env: deps.env
      })
      return deps.transcribeLocalWhisper(nextRequest, {
        ...paths,
        workDir: join(deps.userDataPath, 'transcription-work'),
        language: runtime.language
      })
    },
    transcribeLocalParakeet: (nextRequest) =>
      deps.transcribeLocalParakeet(nextRequest, {
        userDataPath: deps.userDataPath,
        modelId: mode.voiceModelId,
        workDir: join(deps.userDataPath, 'transcription-work')
      })
  })
  const vocabulary = deps.getVocabularySettings()
  const processedTranscript = applyVocabulary(result.transcript, vocabulary)
  const historyModel = config?.transcriptionModel ?? mode.voiceModelId
  const historyLanguage = config?.language ?? mode.language
  const estimatedCostUsd = calculateTranscriptionCostUsd(result.usage, {
    inputCostPerMillionTokens: settings.transcriptionInputCostPerMillionTokens,
    outputCostPerMillionTokens: settings.transcriptionOutputCostPerMillionTokens,
    costPerMinute: settings.transcriptionCostPerMinute
  })
  const historyRecord = deps.appendTranscriptHistoryRecord(deps.transcriptHistoryPath(), {
    transcript: processedTranscript,
    model: historyModel,
    language: historyLanguage,
    audioByteLength: request.audio.byteLength,
    audioDurationSeconds: request.audioDurationSeconds,
    usage: result.usage,
    estimatedCostUsd
  })

  return {
    response: { ...result, transcript: processedTranscript, historyRecord },
    logDetails: {
      transcriptLength: processedTranscript.length,
      rawTranscriptLength: result.transcript.length,
      vocabularyRuleCount: vocabulary.rules.filter((rule) => rule.enabled).length,
      snippetCount: vocabulary.snippets.filter((snippet) => snippet.enabled).length,
      model: historyModel,
      modeId: mode.id,
      engineId: runtime.engineId,
      historyId: historyRecord.id,
      usageType: result.usage?.type,
      totalTokens: totalTokensFromUsage(result.usage),
      estimatedCostUsd,
      audioDurationSeconds: request.audioDurationSeconds
    }
  }
}

function defaultResolveLocalWhisperRuntimePaths(
  _options: Parameters<typeof resolveLocalWhisperRuntimePaths>[0]
): ReturnType<typeof resolveLocalWhisperRuntimePaths> {
  throw new Error('Local Whisper runtime path resolver is not configured')
}
