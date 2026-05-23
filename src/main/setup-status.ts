import type { OpenAISettings, OpenAIVoiceConfig } from '../shared/config'
import type { SetupStatus } from '../shared/ipc'

interface SetupStatusDeps {
  getOpenAISettings(): OpenAISettings
  loadOpenAIConfig(): OpenAIVoiceConfig
  microphoneStatus(): string
  accessibilityTrusted(): boolean
}

export function buildSetupStatus({
  getOpenAISettings,
  loadOpenAIConfig,
  microphoneStatus,
  accessibilityTrusted
}: SetupStatusDeps): SetupStatus {
  const settings = getOpenAISettings()
  const microphone = microphoneStatus()
  const accessibility = accessibilityTrusted()

  try {
    const config = loadOpenAIConfig()
    return {
      speechConfigured: true,
      speechProvider: 'openai',
      speechBaseUrl: config.baseUrl,
      realtimeModel: config.realtimeModel,
      realtimeVoice: config.realtimeVoice,
      transcriptionModel: config.transcriptionModel,
      speechLanguage: config.language,
      microphoneStatus: microphone,
      accessibilityTrusted: accessibility,
      openAISettings: settings
    }
  } catch (error) {
    return {
      speechConfigured: false,
      speechProvider: 'openai',
      speechBaseUrl: settings.baseUrl,
      realtimeModel: settings.realtimeModel,
      realtimeVoice: settings.realtimeVoice,
      transcriptionModel: settings.transcriptionModel,
      speechLanguage: settings.language,
      speechError: error instanceof Error ? error.message : 'OpenAI voice config is invalid',
      microphoneStatus: microphone,
      accessibilityTrusted: accessibility,
      openAISettings: settings
    }
  }
}
