import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app, safeStorage } from 'electron'
import {
  buildOpenAIVoiceConfig,
  defaultOpenAISettings,
  DEFAULT_OPENAI_SETTINGS,
  DEFAULT_DICTATION_PREFERENCES,
  normalizeDictationPreferences,
  type DictationPreferences,
  type DictationPreferencesUpdate,
  type OpenAISettings,
  type OpenAISettingsUpdate,
  type OpenAIVoiceConfig
} from '../shared/config'
import {
  DEFAULT_DICTATION_MODE,
  normalizeDictationMode,
  type DictationMode,
  type DictationModeUpdate
} from '../shared/dictationModes'
import {
  normalizeTranscriptionPricing,
  transcriptionPricingForModel
} from '../shared/transcriptionCost'
import {
  normalizeOnboardingState,
  type OnboardingState
} from '../shared/onboarding'
import {
  defaultVocabularySettings,
  normalizeVocabularySettings,
  type VocabularySettings
} from '../shared/vocabulary'

type ApiKeyStorage = 'safeStorage' | 'plain'

interface StoredOpenAISettings {
  apiKey?: string
  apiKeyStorage?: ApiKeyStorage
  baseUrl?: string
  realtimeModel?: string
  realtimeVoice?: string
  transcriptionModel?: string
  language?: string
  transcriptionInputCostPerMillionTokens?: number
  transcriptionOutputCostPerMillionTokens?: number
  transcriptionCostPerMinute?: number
}

interface StoredSettingsFile {
  openai?: StoredOpenAISettings
  preferences?: DictationPreferencesUpdate
  modes?: {
    default?: DictationModeUpdate
  }
  vocabulary?: Partial<VocabularySettings>
  onboarding?: Partial<OnboardingState>
}

function settingsPath(): string {
  return join(app.getPath('userData'), 'settings.json')
}

function readStore(): StoredSettingsFile {
  const path = settingsPath()
  if (!existsSync(path)) return {}

  try {
    return JSON.parse(readFileSync(path, 'utf8')) as StoredSettingsFile
  } catch {
    return {}
  }
}

function writeStore(store: StoredSettingsFile): void {
  const path = settingsPath()
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(store, null, 2)}\n`, 'utf8')
}

function encryptApiKey(apiKey: string): { value: string; storage: ApiKeyStorage } {
  if (safeStorage.isEncryptionAvailable()) {
    return {
      value: safeStorage.encryptString(apiKey).toString('base64'),
      storage: 'safeStorage'
    }
  }

  return { value: apiKey, storage: 'plain' }
}

function decryptApiKey(settings: StoredOpenAISettings | undefined): string | undefined {
  if (!settings?.apiKey) return undefined
  if (settings.apiKeyStorage === 'safeStorage') {
    try {
      return safeStorage.decryptString(Buffer.from(settings.apiKey, 'base64'))
    } catch {
      return undefined
    }
  }
  return settings.apiKey
}

function settingsPricing(settings: StoredOpenAISettings | undefined, model: string) {
  return normalizeTranscriptionPricing(
    {
      inputCostPerMillionTokens: settings?.transcriptionInputCostPerMillionTokens,
      outputCostPerMillionTokens: settings?.transcriptionOutputCostPerMillionTokens,
      costPerMinute: settings?.transcriptionCostPerMinute
    },
    transcriptionPricingForModel(model)
  )
}

function publicSettings(settings: StoredOpenAISettings | undefined): OpenAISettings {
  const apiKey = decryptApiKey(settings)
  const transcriptionModel =
    settings?.transcriptionModel?.trim() || DEFAULT_OPENAI_SETTINGS.transcriptionModel
  const pricing = settingsPricing(settings, transcriptionModel)
  return {
    apiKeyConfigured: Boolean(apiKey),
    apiKeyStorage: apiKey
      ? settings?.apiKeyStorage === 'safeStorage'
        ? 'safeStorage'
        : 'plain'
      : 'none',
    baseUrl: settings?.baseUrl?.trim() || DEFAULT_OPENAI_SETTINGS.baseUrl,
    realtimeModel: settings?.realtimeModel?.trim() || DEFAULT_OPENAI_SETTINGS.realtimeModel,
    realtimeVoice: settings?.realtimeVoice?.trim() || DEFAULT_OPENAI_SETTINGS.realtimeVoice,
    transcriptionModel,
    language: settings?.language?.trim() || DEFAULT_OPENAI_SETTINGS.language,
    transcriptionInputCostPerMillionTokens: pricing.inputCostPerMillionTokens,
    transcriptionOutputCostPerMillionTokens: pricing.outputCostPerMillionTokens,
    transcriptionCostPerMinute: pricing.costPerMinute
  }
}

export function getOpenAISettings(): OpenAISettings {
  return publicSettings(readStore().openai)
}

export function getDictationPreferences(): DictationPreferences {
  return normalizeDictationPreferences(readStore().preferences)
}

export function saveDictationPreferences(
  update: DictationPreferencesUpdate
): DictationPreferences {
  const store = readStore()
  const existing = normalizeDictationPreferences(store.preferences)
  const next = normalizeDictationPreferences(update, existing)
  store.preferences = {
    shortcutMode: next.shortcutMode,
    silenceAutoStopMs: next.silenceAutoStopMs,
    overlayStyle: next.overlayStyle
  }
  writeStore(store)
  return next
}

export function getDictationModes(): DictationMode[] {
  return [normalizeDictationMode(readStore().modes?.default)]
}

export function getOnboardingState(): OnboardingState {
  return normalizeOnboardingState(readStore().onboarding)
}

export function saveOnboardingState(update: Partial<OnboardingState>): OnboardingState {
  const store = readStore()
  const existing = normalizeOnboardingState(store.onboarding)
  const next = normalizeOnboardingState({ ...existing, ...update })
  store.onboarding = next
  writeStore(store)
  return next
}

export function saveDefaultDictationMode(update: DictationModeUpdate): DictationMode {
  const store = readStore()
  const existing = normalizeDictationMode(store.modes?.default)
  const next = normalizeDictationMode(update, existing)
  store.modes = {
    ...store.modes,
    default: next
  }
  writeStore(store)
  return next
}

export function getVocabularySettings(): VocabularySettings {
  return normalizeVocabularySettings(readStore().vocabulary ?? defaultVocabularySettings())
}

export function saveVocabularySettings(update: VocabularySettings): VocabularySettings {
  const store = readStore()
  const next = normalizeVocabularySettings(update)
  store.vocabulary = next
  writeStore(store)
  return next
}

export function saveOpenAISettings(update: OpenAISettingsUpdate): OpenAISettings {
  const store = readStore()
  const existing = store.openai ?? {}
  const nextTranscriptionModel =
    update.transcriptionModel?.trim() ||
    existing.transcriptionModel ||
    DEFAULT_OPENAI_SETTINGS.transcriptionModel
  const fallbackPricing = settingsPricing(existing, nextTranscriptionModel)
  const nextPricing = normalizeTranscriptionPricing(
    {
      inputCostPerMillionTokens: update.transcriptionInputCostPerMillionTokens,
      outputCostPerMillionTokens: update.transcriptionOutputCostPerMillionTokens,
      costPerMinute: update.transcriptionCostPerMinute
    },
    fallbackPricing
  )
  const next: StoredOpenAISettings = {
    ...existing,
    baseUrl: update.baseUrl?.trim() || existing.baseUrl || DEFAULT_OPENAI_SETTINGS.baseUrl,
    realtimeModel:
      update.realtimeModel?.trim() ||
      existing.realtimeModel ||
      DEFAULT_OPENAI_SETTINGS.realtimeModel,
    realtimeVoice:
      update.realtimeVoice?.trim() ||
      existing.realtimeVoice ||
      DEFAULT_OPENAI_SETTINGS.realtimeVoice,
    transcriptionModel: nextTranscriptionModel,
    language: update.language?.trim() || existing.language || DEFAULT_OPENAI_SETTINGS.language,
    transcriptionInputCostPerMillionTokens: nextPricing.inputCostPerMillionTokens,
    transcriptionOutputCostPerMillionTokens: nextPricing.outputCostPerMillionTokens,
    transcriptionCostPerMinute: nextPricing.costPerMinute
  }

  if (update.clearApiKey) {
    delete next.apiKey
    delete next.apiKeyStorage
  } else if (update.apiKey?.trim()) {
    const encrypted = encryptApiKey(update.apiKey.trim())
    next.apiKey = encrypted.value
    next.apiKeyStorage = encrypted.storage
  }

  store.openai = next
  writeStore(store)
  return publicSettings(next)
}

export function loadOpenAIConfig(): OpenAIVoiceConfig {
  const store = readStore()
  const settings = publicSettings(store.openai)
  return buildOpenAIVoiceConfig(settings, decryptApiKey(store.openai))
}

export function resetOpenAISettingsForTests(): OpenAISettings {
  const store = readStore()
  store.openai = {
    ...DEFAULT_OPENAI_SETTINGS
  }
  store.preferences = {
    shortcutMode: DEFAULT_DICTATION_PREFERENCES.shortcutMode,
    silenceAutoStopMs: DEFAULT_DICTATION_PREFERENCES.silenceAutoStopMs,
    overlayStyle: DEFAULT_DICTATION_PREFERENCES.overlayStyle
  }
  store.modes = {
    default: DEFAULT_DICTATION_MODE
  }
  store.vocabulary = defaultVocabularySettings()
  store.onboarding = normalizeOnboardingState({})
  writeStore(store)
  return defaultOpenAISettings()
}
