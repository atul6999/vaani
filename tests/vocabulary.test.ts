import { describe, expect, it } from 'vitest'
import {
  applyVocabulary,
  defaultVocabularySettings,
  normalizeVocabularySettings
} from '../src/shared/vocabulary'

describe('vocabulary and snippets', () => {
  it('starts with no replacement rules or snippets', () => {
    expect(defaultVocabularySettings()).toEqual({ rules: [], snippets: [] })
  })

  it('applies enabled phrase replacements before enabled snippets', () => {
    const result = applyVocabulary('send this to MMT and add /sig', {
      rules: [
        {
          id: 'rule-1',
          phrase: 'MMT',
          replacement: 'Madras Mindworks',
          enabled: true
        }
      ],
      snippets: [
        {
          id: 'snippet-1',
          trigger: '/sig',
          text: 'Thanks, Atul',
          enabled: true
        }
      ]
    })

    expect(result).toBe('send this to Madras Mindworks and add Thanks, Atul')
  })

  it('trims saved phrase rules before matching transcribed text', () => {
    const result = applyVocabulary('Make my trip.', {
      rules: [
        {
          id: 'rule-1',
          phrase: ' make my trip ',
          replacement: ' MakeMyTrip ',
          enabled: true
        }
      ],
      snippets: []
    })

    expect(result).toBe('MakeMyTrip.')
  })

  it('matches phrase rules across flexible whitespace', () => {
    const result = applyVocabulary('Book make   my trip now', {
      rules: [
        {
          id: 'rule-1',
          phrase: 'make my trip',
          replacement: 'MakeMyTrip',
          enabled: true
        }
      ],
      snippets: []
    })

    expect(result).toBe('Book MakeMyTrip now')
  })

  it('expands snippet triggers from spoken slash variants', () => {
    const settings = {
      rules: [],
      snippets: [
        {
          id: 'snippet-1',
          trigger: '/sig',
          text: 'Thanks, Atul',
          enabled: true
        }
      ]
    }

    expect(applyVocabulary('add slash sig', settings)).toBe('add Thanks, Atul')
    expect(applyVocabulary('add forward slash sig.', settings)).toBe('add Thanks, Atul.')
    expect(applyVocabulary('add snippet sig', settings)).toBe('add Thanks, Atul')
    expect(applyVocabulary('add insert snippet sig', settings)).toBe('add Thanks, Atul')
  })

  it('expands history snippet triggers when spoken as words', () => {
    const result = applyVocabulary('please add snippet launch update for', {
      rules: [],
      snippets: [
        {
          id: 'snippet-1',
          trigger: '/launch-update-for',
          text: 'Launch update for today',
          enabled: true
        }
      ]
    })

    expect(result).toBe('please add Launch update for today')
  })

  it('expands spoken snippet triggers through common ASR homophones', () => {
    const result = applyVocabulary('Slash A can you?', {
      rules: [],
      snippets: [
        {
          id: 'snippet-1',
          trigger: '/hey-can-you',
          text: 'Hey, can you hear me?',
          enabled: true
        }
      ]
    })

    expect(result).toBe('Hey, can you hear me?')
  })

  it('ignores disabled or empty entries while normalizing', () => {
    expect(
      normalizeVocabularySettings({
        rules: [
          { id: 'keep', phrase: 'foo', replacement: 'bar', enabled: true },
          { id: '', phrase: ' ', replacement: 'unused', enabled: true }
        ],
        snippets: [
          { id: 'off', trigger: '/off', text: 'Off', enabled: false },
          { id: 'bad', trigger: '', text: 'Unused', enabled: true }
        ]
      })
    ).toEqual({
      rules: [{ id: 'keep', phrase: 'foo', replacement: 'bar', enabled: true }],
      snippets: [{ id: 'off', trigger: '/off', text: 'Off', enabled: false }]
    })
  })
})
