import { ipcMain } from 'electron'
import type { DictationPreferencesUpdate, OpenAISettingsUpdate } from '../shared/config'
import type { DictationModeUpdate } from '../shared/dictationModes'
import type { RendererLogEvent } from '../shared/ipc'
import { IPC_CHANNELS } from '../shared/ipcChannels'
import { LOG_EVENTS } from '../shared/loggingEvents'
import { modelById } from '../shared/modelCatalog'
import type { OnboardingState } from '../shared/onboarding'
import type { DiagnosticTestResult } from '../shared/openai'
import type { VocabularySettings } from '../shared/vocabulary'
import { readAppLogTail, writeAppLog, logMain } from './app-log'
import { downloadLocalModelArtifacts } from './local-model-download'
import {
  readLocalModelStates,
  removeLocalModel
} from './local-model-store'
import {
  resolveLocalWhisperRuntimePaths,
  transcribeWithLocalWhisper
} from './local-whisper-runtime'
import { transcribeWithLocalParakeet } from './local-parakeet-runtime'
import {
  deleteLocalModel as deleteLocalModelUseCase,
  downloadLocalModel as downloadLocalModelUseCase
} from './model-download-usecase'
import { listOpenAIModels, testOpenAIConnection } from './openai-connection'
import { transcribeWithOpenAI } from './openai-transcription'
import { pasteTextPreservingClipboard, type ClipboardPort } from './paste'
import type { RecordingStateMachine } from './recording-state'
import {
  appendTranscriptHistoryRecord,
  deleteTranscriptHistoryRecords,
  listTranscriptHistoryRecords,
  transcriptHistoryPath
} from './transcript-history'
import {
  getOpenAISettings,
  getDictationPreferences,
  getDictationModes,
  getOnboardingState,
  getVocabularySettings,
  loadOpenAIConfig,
  saveDefaultDictationMode,
  saveDictationPreferences,
  saveOnboardingState,
  saveOpenAISettings,
  saveVocabularySettings
} from './settings-store'
import { buildSetupStatus } from './setup-status'
import { transcribeCurrentDictation } from './transcription-session'
import { transcribeWithEngine } from './transcription-engine'

interface VoiceIpcDeps {
  clipboard: ClipboardPort
  env: Record<string, string | undefined>
  getLaunchAtLogin(): boolean
  getResourcesPath(): string
  getUserDataPath(): string
  hideOverlay(): void
  openAccessibilitySettings(): Promise<void>
  recordingState: RecordingStateMachine
  registerShortcuts(): void
  requestMicrophonePermission(): Promise<boolean>
  sendPasteKeystroke(): Promise<void>
  setLaunchAtLogin(enabled: boolean): boolean
  stopRecording(): void
  accessibilityTrusted(prompt?: boolean): boolean
  microphoneStatus(): string
  unregisterShortcuts(): void
  refreshShortcuts(): void
}

export function registerVoiceIpc(deps: VoiceIpcDeps): void {
  ipcMain.on(IPC_CHANNELS.log, (_event, event: RendererLogEvent) => {
    writeAppLog({
      level: event.level,
      source: 'renderer',
      event: event.event,
      details: event.details
    })
  })

  ipcMain.handle(IPC_CHANNELS.getOpenAISettings, () => getOpenAISettings())

  ipcMain.handle(IPC_CHANNELS.getDictationPreferences, () => getDictationPreferences())

  ipcMain.handle(IPC_CHANNELS.getDictationModes, () => getDictationModes())

  ipcMain.handle(IPC_CHANNELS.getOnboardingState, () => getOnboardingState())

  ipcMain.handle(IPC_CHANNELS.saveOnboardingState, (_event, update: Partial<OnboardingState>) => {
    logMain('onboarding.state.save.requested', {
      completed: update.completed,
      dismissed: update.dismissed,
      version: update.version
    })
    const state = saveOnboardingState(update)
    logMain('onboarding.state.save.finished', { ...state })
    return state
  })

  ipcMain.handle(IPC_CHANNELS.getVocabularySettings, () => getVocabularySettings())

  ipcMain.handle(IPC_CHANNELS.setShortcutCaptureActive, (_event, active: boolean) => {
    logMain('shortcut.capture.state.requested', { active })
    if (active) {
      deps.unregisterShortcuts()
      return true
    }

    deps.registerShortcuts()
    return true
  })

  ipcMain.handle(IPC_CHANNELS.saveOpenAISettings, (_event, update: OpenAISettingsUpdate) => {
    logMain('openai.settings.save.requested', {
      hasApiKeyUpdate: Boolean(update.apiKey?.trim()),
      clearApiKey: Boolean(update.clearApiKey),
      baseUrl: update.baseUrl,
      realtimeModel: update.realtimeModel,
      realtimeVoice: update.realtimeVoice,
      transcriptionModel: update.transcriptionModel,
      language: update.language
    })
    return saveOpenAISettings(update)
  })

  ipcMain.handle(
    IPC_CHANNELS.saveDictationPreferences,
    (_event, update: DictationPreferencesUpdate) => {
      logMain('dictation.preferences.save.requested', {
        shortcutMode: update.shortcutMode,
        silenceAutoStopMs: update.silenceAutoStopMs,
        overlayStyle: update.overlayStyle
      })
      const preferences = saveDictationPreferences(update)
      logMain('dictation.preferences.save.finished', { ...preferences })
      return preferences
    }
  )

  ipcMain.handle(IPC_CHANNELS.saveDefaultDictationMode, (_event, update: DictationModeUpdate) => {
    logMain('dictation.mode.save.requested', {
      name: update.name,
      preset: update.preset,
      language: update.language,
      voiceModelId: update.voiceModelId,
      autoPaste: update.autoPaste,
      autoCapitalize: update.autoCapitalize,
      shortcut: update.shortcut
    })
    const mode = saveDefaultDictationMode(update)
    logMain('dictation.mode.save.finished', { ...mode })
    deps.refreshShortcuts()
    return mode
  })

  ipcMain.handle(IPC_CHANNELS.saveVocabularySettings, (_event, update: VocabularySettings) => {
    logMain('vocabulary.save.requested', {
      ruleCount: update.rules.length,
      snippetCount: update.snippets.length
    })
    const vocabulary = saveVocabularySettings(update)
    logMain('vocabulary.save.finished', {
      ruleCount: vocabulary.rules.length,
      snippetCount: vocabulary.snippets.length
    })
    return vocabulary
  })

  ipcMain.handle(IPC_CHANNELS.testOpenAIConnection, async () => {
    logMain('openai.connection.test.requested')
    try {
      const config = loadOpenAIConfig()
      const result = await testOpenAIConnection(config)
      logMain(result.ok ? 'openai.connection.test.ok' : 'openai.connection.test.failed', {
        baseUrl: result.baseUrl,
        transcriptionModel: result.transcriptionModel,
        status: result.status,
        statusText: result.statusText,
        error: result.error,
        hint: result.hint,
        elapsedMs: result.elapsedMs
      }, result.ok ? 'info' : 'error')
      return result
    } catch (error) {
      const result = {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        elapsedMs: 0
      }
      logMain('openai.connection.test.failed', result, 'error')
      return result
    }
  })

  ipcMain.handle(IPC_CHANNELS.listOpenAIModels, async () => {
    logMain('openai.models.list.requested')
    try {
      const config = loadOpenAIConfig()
      const result = await listOpenAIModels(config)
      logMain(result.ok ? 'openai.models.list.ok' : 'openai.models.list.failed', {
        modelCount: result.models.length,
        transcriptionModelCount: result.transcriptionModels.length,
        status: result.status,
        error: result.error,
        hint: result.hint,
        elapsedMs: result.elapsedMs
      }, result.ok ? 'info' : 'error')
      return result
    } catch (error) {
      const result = {
        ok: false,
        models: [],
        transcriptionModels: [],
        error: error instanceof Error ? error.message : String(error),
        elapsedMs: 0
      }
      logMain('openai.models.list.failed', result, 'error')
      return result
    }
  })

  ipcMain.handle(IPC_CHANNELS.runDiagnosticTests, async () => {
    logMain('diagnostics.run.requested')
    const results = await runDiagnosticTests(deps)
    logMain('diagnostics.run.finished', {
      successCount: results.filter((result) => result.status === 'success').length,
      failedCount: results.filter((result) => result.status === 'failed').length
    })
    return results
  })

  ipcMain.handle(IPC_CHANNELS.readAppLogs, (_event, maxLines?: number) => {
    const lines = readAppLogTail(undefined, maxLines ?? 160)
    logMain('logs.read', { lineCount: lines.length })
    return lines
  })

  ipcMain.handle(IPC_CHANNELS.listLocalModelStates, () => {
    const states = readLocalModelStates(deps.getUserDataPath())
    logMain('local.models.listed', { count: states.length })
    return states
  })

  ipcMain.handle(IPC_CHANNELS.downloadLocalModel, async (_event, modelId: string) => {
    logMain('local.model.download.requested', { modelId })
    try {
      const state = await downloadLocalModelUseCase(modelId, {
        userDataPath: deps.getUserDataPath(),
        modelById,
        downloadArtifacts: downloadLocalModelArtifacts,
        onProgress: (nextState) => {
          logMain('local.model.download.progress', {
            modelId,
            bytesDownloaded: nextState.bytesDownloaded,
            bytesTotal: nextState.bytesTotal
          })
        }
      })
      logMain(state.status === 'ready' ? 'local.model.download.finished' : 'local.model.download.failed', {
        modelId,
        status: state.status,
        bytesDownloaded: state.bytesDownloaded,
        bytesTotal: state.bytesTotal,
        error: state.error
      }, state.status === 'failed' ? 'error' : 'info')
      return state
    } catch (error) {
      logMain(
        'local.model.download.failed',
        { modelId, error: error instanceof Error ? error.message : String(error) },
        'error'
      )
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.deleteLocalModel, (_event, modelId: string) => {
    logMain('local.model.delete.requested', { modelId })
    const state = deleteLocalModelUseCase(modelId, {
      userDataPath: deps.getUserDataPath(),
      removeModel: removeLocalModel
    })
    logMain('local.model.delete.finished', { modelId, status: state.status })
    return state
  })

  ipcMain.handle(IPC_CHANNELS.listTranscriptHistory, () => {
    const records = listTranscriptHistoryRecords()
    logMain('transcript.history.listed', { count: records.length })
    return records
  })

  ipcMain.handle(IPC_CHANNELS.deleteTranscriptHistory, (_event, ids: string[]) => {
    const records = deleteTranscriptHistoryRecords(transcriptHistoryPath(), ids)
    logMain('transcript.history.deleted', { deletedCount: ids.length, remainingCount: records.length })
    return records
  })

  ipcMain.handle(IPC_CHANNELS.getSetupStatus, () => {
    return buildSetupStatus({
      getOpenAISettings,
      loadOpenAIConfig,
      microphoneStatus: deps.microphoneStatus,
      accessibilityTrusted: deps.accessibilityTrusted
    })
  })

  ipcMain.handle(IPC_CHANNELS.requestMicrophonePermission, async () => {
    logMain('permission.microphone.requested')
    const granted = await deps.requestMicrophonePermission()
    logMain('permission.microphone.result', { granted })
    return granted
  })

  ipcMain.handle(IPC_CHANNELS.openAccessibilitySettings, () => deps.openAccessibilitySettings())

  ipcMain.handle(IPC_CHANNELS.getLaunchAtLogin, () => deps.getLaunchAtLogin())

  ipcMain.handle(IPC_CHANNELS.setLaunchAtLogin, (_event, enabled: boolean) => {
    const openAtLogin = deps.setLaunchAtLogin(enabled)
    logMain('macos.launch_at_login.updated', { enabled: openAtLogin })
    return openAtLogin
  })

  ipcMain.handle(IPC_CHANNELS.pasteTranscript, async (_event, text: string) => {
    logMain('paste.requested', { textLength: text.length })
    try {
      const result = await pasteTextPreservingClipboard(text, {
        clipboard: deps.clipboard,
        sendPasteKeystroke: deps.sendPasteKeystroke
      })
      logMain('paste.result', result)
      return result
    } catch (error) {
      logMain(
        'paste.failed',
        { message: error instanceof Error ? error.message : String(error) },
        'error'
      )
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.transcribeAudio, async (_event, request) => {
    logMain(LOG_EVENTS.transcriptionRequested, {
      mimeType: request.mimeType,
      byteLength: request.audio.byteLength
    })
    try {
      const result = await transcribeCurrentDictation(request, {
        userDataPath: deps.getUserDataPath(),
        resourcesPath: deps.getResourcesPath(),
        env: deps.env,
        getOpenAISettings,
        getDictationModes,
        getVocabularySettings,
        loadOpenAIConfig,
        transcriptHistoryPath,
        appendTranscriptHistoryRecord,
        transcribeWithEngine,
        transcribeOpenAI: transcribeWithOpenAI,
        resolveLocalWhisperRuntimePaths,
        transcribeLocalWhisper: transcribeWithLocalWhisper,
        transcribeLocalParakeet: transcribeWithLocalParakeet
      })
      logMain(LOG_EVENTS.transcriptionResult, result.logDetails)
      return result.response
    } catch (error) {
      logMain(
        LOG_EVENTS.transcriptionFailed,
        { message: error instanceof Error ? error.message : String(error) },
        'error'
      )
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.autoStopDictation, (_event, reason: 'silence') => {
    const snapshot = deps.recordingState.snapshot()
    logMain('dictation.auto_stop.requested', { reason, state: snapshot })
    if (!snapshot.isRecording) return false

    const result = deps.recordingState.press()
    if (result.action === 'stop') {
      deps.stopRecording()
      return true
    }
    return false
  })

  ipcMain.handle(IPC_CHANNELS.hideOverlay, () => {
    deps.hideOverlay()
  })
}

function permissionStatus(
  microphoneStatus: string
): Pick<DiagnosticTestResult, 'status' | 'detail' | 'hint'> {
  if (microphoneStatus === 'granted') {
    return { status: 'success', detail: 'Microphone access is granted.' }
  }
  return {
    status: 'failed',
    detail: `Microphone access is ${microphoneStatus}.`,
    hint: 'Open Settings and enable microphone access.'
  }
}

async function runDiagnosticTests({
  microphoneStatus,
  accessibilityTrusted
}: Pick<VoiceIpcDeps, 'microphoneStatus' | 'accessibilityTrusted'>): Promise<DiagnosticTestResult[]> {
  const results: DiagnosticTestResult[] = []
  const settings = getOpenAISettings()

  results.push({
    id: 'openai-key',
    label: 'OpenAI API key',
    status: settings.apiKeyConfigured ? 'success' : 'failed',
    detail: settings.apiKeyConfigured
      ? `Saved locally with ${settings.apiKeyStorage}.`
      : 'No OpenAI API key is saved.',
    hint: settings.apiKeyConfigured ? undefined : 'Save your OpenAI key in Settings.'
  })

  try {
    const config = loadOpenAIConfig()
    const connection = await testOpenAIConnection(config)
    results.push({
      id: 'openai-connection',
      label: 'OpenAI connection',
      status: connection.ok ? 'success' : 'failed',
      detail: connection.ok
        ? `${connection.transcriptionModel} responded with ${connection.status}.`
        : connection.error ?? 'Connection failed.',
      hint: connection.hint
    })

    const models = await listOpenAIModels(config)
    results.push({
      id: 'openai-models',
      label: 'Model list',
      status: models.ok ? 'success' : 'failed',
      detail: models.ok
        ? `${models.models.length} models found, ${models.transcriptionModels.length} transcription models highlighted.`
        : models.error ?? 'Could not list models.',
      hint: models.hint
    })

    results.push({
      id: 'transcription-model',
      label: 'Selected transcription model',
      status: models.transcriptionModels.some((model) => model.id === config.transcriptionModel)
        ? 'success'
        : 'failed',
      detail: config.transcriptionModel,
      hint: 'Use Settings to load models and choose a transcription model.'
    })
  } catch (error) {
    results.push({
      id: 'openai-connection',
      label: 'OpenAI connection',
      status: 'failed',
      detail: error instanceof Error ? error.message : String(error)
    })
  }

  const microphone = permissionStatus(microphoneStatus())
  results.push({
    id: 'microphone',
    label: 'Microphone permission',
    ...microphone
  })

  const accessibility = accessibilityTrusted()
  results.push({
    id: 'accessibility',
    label: 'Accessibility permission',
    status: accessibility ? 'success' : 'failed',
    detail: accessibility ? 'Accessibility access is trusted.' : 'Accessibility access is not enabled.',
    hint: accessibility ? undefined : 'Enable Accessibility so direct paste can work.'
  })

  return results
}
