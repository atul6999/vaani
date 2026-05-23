import { describe, expect, test } from 'vitest'
import {
  buildOpenAIVoiceConfig,
  DEFAULT_DICTATION_PREFERENCES,
  defaultOpenAISettings,
  DEFAULT_OPENAI_SETTINGS,
  normalizeDictationPreferences
} from '../src/shared/config'

describe('defaultOpenAISettings', () => {
  test('returns OpenAI defaults without a configured key', () => {
    expect(defaultOpenAISettings()).toEqual({
      ...DEFAULT_OPENAI_SETTINGS,
      apiKeyConfigured: false,
      apiKeyStorage: 'none'
    })
  })
})

describe('buildOpenAIVoiceConfig', () => {
  test('returns runtime OpenAI config from saved settings and key', () => {
    const config = buildOpenAIVoiceConfig(defaultOpenAISettings(), 'openai-key')
    expect(config).toEqual({
      key: 'openai-key',
      baseUrl: 'https://api.openai.com/v1',
      realtimeModel: 'gpt-4o-realtime-preview',
      realtimeVoice: 'alloy',
      transcriptionModel: 'gpt-4o-mini-transcribe',
      language: 'en'
    })
  })

  test('uses saved OpenAI voice settings', () => {
    const config = buildOpenAIVoiceConfig(
      {
        apiKeyConfigured: true,
        apiKeyStorage: 'safeStorage',
        baseUrl: 'https://example.test/v1',
        realtimeModel: 'gpt-4o-realtime-preview',
        realtimeVoice: 'verse',
        transcriptionModel: 'gpt-4o-transcribe',
        language: 'hi',
        transcriptionInputCostPerMillionTokens: 2.5,
        transcriptionOutputCostPerMillionTokens: 10,
        transcriptionCostPerMinute: 0.006
      },
      'openai-key'
    )

    expect(config).toMatchObject({
      baseUrl: 'https://example.test/v1',
      realtimeModel: 'gpt-4o-realtime-preview',
      realtimeVoice: 'verse',
      transcriptionModel: 'gpt-4o-transcribe',
      language: 'hi'
    })
  })

  test('throws a setup error when the OpenAI key is missing', () => {
    expect(() => buildOpenAIVoiceConfig(defaultOpenAISettings(), '')).toThrow(
      'OpenAI API key is required in Settings'
    )
  })
})

describe('normalizeDictationPreferences', () => {
  test('returns default dictation preferences', () => {
    expect(normalizeDictationPreferences()).toEqual(DEFAULT_DICTATION_PREFERENCES)
  })

  test('normalizes valid preference updates', () => {
    expect(
      normalizeDictationPreferences({
        silenceAutoStopMs: 8000,
        overlayStyle: 'mini',
        shortcutMode: 'hold'
      })
    ).toMatchObject({
      silenceAutoStopMs: 8000,
      overlayStyle: 'mini',
      shortcutMode: 'hold'
    })
  })

  test('clamps unsafe silence settings and ignores unknown choices', () => {
    expect(
      normalizeDictationPreferences({
        silenceAutoStopMs: 250,
        overlayStyle: 'giant',
        shortcutMode: 'press'
      })
    ).toMatchObject({
      silenceAutoStopMs: 1000,
      overlayStyle: DEFAULT_DICTATION_PREFERENCES.overlayStyle,
      shortcutMode: DEFAULT_DICTATION_PREFERENCES.shortcutMode
    })
  })
})
