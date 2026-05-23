import { describe, expect, it } from 'vitest'
import { navGlyph, pageSubtitle, pageTitle } from '../src/renderer/navigationPresentation'

describe('renderer navigation presentation', () => {
  it('presents app page titles and subtitles', () => {
    expect(pageTitle('home')).toBe('Vaani')
    expect(pageTitle('history')).toBe('Your Prompts')
    expect(pageTitle('models')).toBe('Models')
    expect(pageSubtitle('vocabulary')).toBe('Teach Vaani your names, terms, and reusable phrases.')
  })

  it('uses stable compact navigation glyphs', () => {
    expect(navGlyph('home')).toBe('HM')
    expect(navGlyph('modes')).toBe('MO')
    expect(navGlyph('models')).toBe('AI')
    expect(navGlyph('vocabulary')).toBe('VO')
    expect(navGlyph('history')).toBe('HI')
    expect(navGlyph('settings')).toBe('SE')
    expect(navGlyph('tests')).toBe('CK')
  })
})
