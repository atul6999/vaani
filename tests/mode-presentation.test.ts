import { describe, expect, it } from 'vitest'
import { modelById } from '../src/shared/modelCatalog'
import { modeModelBadges, modeModelFacts, shortcutKeycaps } from '../src/shared/modePresentation'

describe('mode presentation', () => {
  it('turns shortcut strings into keycap labels', () => {
    expect(shortcutKeycaps('Option + Space')).toEqual(['Option', 'Space'])
    expect(shortcutKeycaps('Cmd+Shift+D')).toEqual(['Command', 'Shift', 'D'])
  })

  it('summarizes local whisper model details for the modes editor', () => {
    const facts = modeModelFacts(modelById('whisper-base-multilingual-q5_1'))

    expect(facts).toEqual([
      { label: 'Type', value: 'Voice' },
      { label: 'Runtime', value: 'whisper.cpp' },
      { label: 'Speed', value: '3 / 5', rating: 3 },
      { label: 'Accuracy', value: '3 / 5', rating: 3 },
      { label: 'Best for', value: 'Everyday multilingual offline dictation' },
      { label: 'Size', value: '57 MB' },
      { label: 'Language', value: 'Multilingual' },
      { label: 'Powered by', value: 'GGML' }
    ])
  })

  it('builds compact model badges from model metadata', () => {
    expect(modeModelBadges(modelById('whisper-base-multilingual-q5_1'))).toEqual([
      'Local',
      'Multilingual',
      'Offline'
    ])
    expect(modeModelBadges(modelById('openai-gpt-4o-mini-transcribe'))).toEqual([
      'Cloud',
      'Multilingual',
      'Online'
    ])
    expect(modeModelBadges(modelById('parakeet-v2'))).toEqual([
      'Preview',
      'English only',
      'Offline'
    ])
  })
})
