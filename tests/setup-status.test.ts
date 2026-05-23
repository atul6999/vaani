import { describe, expect, it } from 'vitest'
import { buildSetupStatus } from '../src/main/setup-status'
import type { OpenAISettings, OpenAIVoiceConfig } from '../src/shared/config'

const settings: OpenAISettings = {
  apiKeyConfigured: true,
  apiKeyStorage: 'safeStorage',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en',
  transcriptionInputCostPerMillionTokens: 2.5,
  transcriptionOutputCostPerMillionTokens: 10,
  transcriptionCostPerMinute: 0
}

const config: OpenAIVoiceConfig = {
  key: 'secret',
  baseUrl: 'https://voice.example/v1',
  realtimeModel: 'gpt-4o-realtime-preview-2025-01-01',
  realtimeVoice: 'verse',
  transcriptionModel: 'gpt-4o-transcribe',
  language: 'hi'
}

describe('buildSetupStatus', () => {
  it('returns configured speech details from the runtime OpenAI config', () => {
    const status = buildSetupStatus({
      getOpenAISettings: () => settings,
      loadOpenAIConfig: () => config,
      microphoneStatus: () => 'granted',
      accessibilityTrusted: () => true
    })

    expect(status).toMatchObject({
      speechConfigured: true,
      speechProvider: 'openai',
      speechBaseUrl: 'https://voice.example/v1',
      realtimeModel: 'gpt-4o-realtime-preview-2025-01-01',
      realtimeVoice: 'verse',
      transcriptionModel: 'gpt-4o-transcribe',
      speechLanguage: 'hi',
      microphoneStatus: 'granted',
      accessibilityTrusted: true,
      openAISettings: settings
    })
  })

  it('returns unconfigured speech details from public settings when config loading fails', () => {
    const status = buildSetupStatus({
      getOpenAISettings: () => settings,
      loadOpenAIConfig: () => {
        throw new Error('OpenAI API key is required')
      },
      microphoneStatus: () => 'denied',
      accessibilityTrusted: () => false
    })

    expect(status).toMatchObject({
      speechConfigured: false,
      speechProvider: 'openai',
      speechBaseUrl: settings.baseUrl,
      realtimeModel: settings.realtimeModel,
      realtimeVoice: settings.realtimeVoice,
      transcriptionModel: settings.transcriptionModel,
      speechLanguage: settings.language,
      speechError: 'OpenAI API key is required',
      microphoneStatus: 'denied',
      accessibilityTrusted: false,
      openAISettings: settings
    })
  })
})
