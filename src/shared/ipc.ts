import type {
  DictationPreferences,
  DictationPreferencesUpdate,
  OpenAISettings,
  OpenAISettingsUpdate
} from './config'
import type { DictationMode, DictationModeUpdate } from './dictationModes'
import type { LogLevel, LogPayload } from './logging'
import type { LocalModelState } from './localModels'
import type { OnboardingState } from './onboarding'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult,
  DiagnosticTestResult,
  OpenAIConnectionTestResult,
  OpenAIModelListResult
} from './openai'
import type { TranscriptHistoryRecord } from './transcriptHistory'
import type { VocabularySettings } from './vocabulary'

export interface SetupStatus {
  speechConfigured: boolean
  speechProvider: 'openai'
  speechBaseUrl?: string
  realtimeModel?: string
  realtimeVoice?: string
  transcriptionModel?: string
  speechLanguage: string
  speechError?: string
  microphoneStatus: string
  accessibilityTrusted: boolean
  openAISettings: OpenAISettings
}

export type PasteResult = { status: 'pasted' } | { status: 'empty' }

export interface RendererLogEvent {
  level: LogLevel
  event: string
  details?: LogPayload
}

export interface VoicePocApi {
  getSetupStatus(): Promise<SetupStatus>
  getOpenAISettings(): Promise<OpenAISettings>
  saveOpenAISettings(update: OpenAISettingsUpdate): Promise<OpenAISettings>
  getDictationPreferences(): Promise<DictationPreferences>
  saveDictationPreferences(update: DictationPreferencesUpdate): Promise<DictationPreferences>
  getDictationModes(): Promise<DictationMode[]>
  saveDefaultDictationMode(update: DictationModeUpdate): Promise<DictationMode>
  getOnboardingState(): Promise<OnboardingState>
  saveOnboardingState(update: Partial<OnboardingState>): Promise<OnboardingState>
  getVocabularySettings(): Promise<VocabularySettings>
  saveVocabularySettings(update: VocabularySettings): Promise<VocabularySettings>
  testOpenAIConnection(): Promise<OpenAIConnectionTestResult>
  listOpenAIModels(): Promise<OpenAIModelListResult>
  runDiagnosticTests(): Promise<DiagnosticTestResult[]>
  readAppLogs(maxLines?: number): Promise<string[]>
  listLocalModelStates(): Promise<LocalModelState[]>
  downloadLocalModel(modelId: string): Promise<LocalModelState>
  deleteLocalModel(modelId: string): Promise<LocalModelState>
  listTranscriptHistory(): Promise<TranscriptHistoryRecord[]>
  deleteTranscriptHistory(ids: string[]): Promise<TranscriptHistoryRecord[]>
  transcribeAudio(request: AudioTranscriptionRequest): Promise<AudioTranscriptionResult>
  autoStopDictation(reason: 'silence'): Promise<boolean>
  requestMicrophonePermission(): Promise<boolean>
  openAccessibilitySettings(): Promise<void>
  getLaunchAtLogin(): Promise<boolean>
  setLaunchAtLogin(enabled: boolean): Promise<boolean>
  setShortcutCaptureActive(active: boolean): Promise<boolean>
  pasteTranscript(text: string): Promise<PasteResult>
  hideOverlay(): Promise<void>
  log(event: RendererLogEvent): void
  onDictationStart(callback: () => void): () => void
  onDictationStop(callback: () => void): () => void
  onDictationCancel(callback: () => void): () => void
}
