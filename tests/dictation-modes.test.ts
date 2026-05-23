import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DICTATION_MODE,
  defaultDictationModes,
  normalizeDictationMode
} from '../src/shared/dictationModes'

describe('dictation modes', () => {
  it('ships with one default mode', () => {
    expect(defaultDictationModes()).toEqual([DEFAULT_DICTATION_MODE])
  })

  it('keeps the default mode ready for direct paste dictation', () => {
    expect(DEFAULT_DICTATION_MODE).toMatchObject({
      id: 'default',
      name: 'Default',
      preset: 'general',
      autoPaste: true,
      autoCapitalize: true,
      shortcut: 'Option + Space'
    })
  })

  it('normalizes editable mode fields while preserving the default id', () => {
    expect(
      normalizeDictationMode({
        id: 'custom',
        name: '  Emails  ',
        preset: 'email',
        language: ' hi ',
        voiceModelId: 'openai-gpt-4o-transcribe',
        autoPaste: false,
        autoCapitalize: false,
        shortcut: 'Command + Shift + Space'
      })
    ).toMatchObject({
      id: 'default',
      name: 'Emails',
      preset: 'email',
      language: 'hi',
      voiceModelId: 'openai-gpt-4o-transcribe',
      autoPaste: false,
      autoCapitalize: false,
      shortcut: 'Command + Shift + Space'
    })
  })

  it('falls back from unknown presets and empty fields', () => {
    expect(
      normalizeDictationMode({
        name: ' ',
        preset: 'meeting',
        language: '',
        voiceModelId: '',
        shortcut: ''
      })
    ).toEqual(DEFAULT_DICTATION_MODE)
  })
})
