export interface OpenAIVoiceConfig {
  key: string
  baseUrl: string
  realtimeModel: string
  realtimeVoice: string
  transcriptionModel: string
  language: string
}

export interface OpenAISettings {
  apiKeyConfigured: boolean
  apiKeyStorage: 'safeStorage' | 'plain' | 'none'
  baseUrl: string
  realtimeModel: string
  realtimeVoice: string
  transcriptionModel: string
  language: string
  transcriptionInputCostPerMillionTokens: number
  transcriptionOutputCostPerMillionTokens: number
  transcriptionCostPerMinute: number
}

export interface OpenAISettingsUpdate {
  apiKey?: string
  clearApiKey?: boolean
  baseUrl?: string
  realtimeModel?: string
  realtimeVoice?: string
  transcriptionModel?: string
  language?: string
  transcriptionInputCostPerMillionTokens?: number
  transcriptionOutputCostPerMillionTokens?: number
  transcriptionCostPerMinute?: number
}

export type OverlayStyle = 'classic' | 'mini' | 'hidden'
export type ShortcutMode = 'toggle' | 'hold'

export interface DictationPreferences {
  shortcut: string
  shortcutLabel: string
  shortcutMode: ShortcutMode
  silenceAutoStopMs: number
  overlayStyle: OverlayStyle
}

export interface DictationPreferencesUpdate {
  shortcutMode?: unknown
  silenceAutoStopMs?: unknown
  overlayStyle?: unknown
}

export const DEFAULT_OPENAI_SETTINGS: Omit<OpenAISettings, 'apiKeyConfigured' | 'apiKeyStorage'> = {
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en',
  transcriptionInputCostPerMillionTokens: 1.25,
  transcriptionOutputCostPerMillionTokens: 5,
  transcriptionCostPerMinute: 0.003
}

export const MIN_SILENCE_AUTO_STOP_MS = 1000
export const MAX_SILENCE_AUTO_STOP_MS = 30000

export const DEFAULT_DICTATION_PREFERENCES: DictationPreferences = {
  shortcut: 'Alt+Space',
  shortcutLabel: 'Option + Space',
  shortcutMode: 'toggle',
  silenceAutoStopMs: 5000,
  overlayStyle: 'classic'
}

function readRequired(value: string | undefined, name: string): string {
  const trimmed = value?.trim()
  if (!trimmed) {
    throw new Error(`${name} is required in Settings`)
  }
  return trimmed
}

function cleanOptional(value: string | undefined, fallback: string): string {
  return value?.trim() || fallback
}

export function buildOpenAIVoiceConfig(
  settings: OpenAISettings,
  apiKey: string | undefined
): OpenAIVoiceConfig {
  return {
    key: readRequired(apiKey, 'OpenAI API key'),
    baseUrl: cleanOptional(settings.baseUrl, DEFAULT_OPENAI_SETTINGS.baseUrl),
    realtimeModel: cleanOptional(settings.realtimeModel, DEFAULT_OPENAI_SETTINGS.realtimeModel),
    realtimeVoice: cleanOptional(settings.realtimeVoice, DEFAULT_OPENAI_SETTINGS.realtimeVoice),
    transcriptionModel: cleanOptional(
      settings.transcriptionModel,
      DEFAULT_OPENAI_SETTINGS.transcriptionModel
    ),
    language: cleanOptional(settings.language, DEFAULT_OPENAI_SETTINGS.language)
  }
}

export function defaultOpenAISettings(): OpenAISettings {
  return {
    ...DEFAULT_OPENAI_SETTINGS,
    apiKeyConfigured: false,
    apiKeyStorage: 'none'
  }
}

export function normalizeDictationPreferences(
  update: DictationPreferencesUpdate = {},
  fallback: DictationPreferences = DEFAULT_DICTATION_PREFERENCES
): DictationPreferences {
  return {
    shortcut: DEFAULT_DICTATION_PREFERENCES.shortcut,
    shortcutLabel: DEFAULT_DICTATION_PREFERENCES.shortcutLabel,
    shortcutMode: isShortcutMode(update.shortcutMode) ? update.shortcutMode : fallback.shortcutMode,
    silenceAutoStopMs: normalizeSilenceAutoStopMs(
      update.silenceAutoStopMs,
      fallback.silenceAutoStopMs
    ),
    overlayStyle: isOverlayStyle(update.overlayStyle) ? update.overlayStyle : fallback.overlayStyle
  }
}

function normalizeSilenceAutoStopMs(value: unknown, fallback: number): number {
  const numericValue = typeof value === 'number' ? value : fallback
  if (!Number.isFinite(numericValue)) return fallback

  return Math.min(
    MAX_SILENCE_AUTO_STOP_MS,
    Math.max(MIN_SILENCE_AUTO_STOP_MS, Math.round(numericValue))
  )
}

function isOverlayStyle(value: unknown): value is OverlayStyle {
  return value === 'classic' || value === 'mini' || value === 'hidden'
}

function isShortcutMode(value: unknown): value is ShortcutMode {
  return value === 'toggle' || value === 'hold'
}
