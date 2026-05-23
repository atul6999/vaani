import { describe, expect, test } from 'vitest'
import { combineTranscriptSegments, hasUsableTranscript } from '../src/shared/transcript'

describe('combineTranscriptSegments', () => {
  test('trims and joins recognized phrases with single spaces', () => {
    expect(combineTranscriptSegments([' Hello there. ', '  How are you? '])).toBe(
      'Hello there. How are you?'
    )
  })

  test('filters empty and whitespace-only segments', () => {
    expect(combineTranscriptSegments(['', '   ', 'Ship it.', '\n', 'Today.'])).toBe(
      'Ship it. Today.'
    )
  })

  test('uses a trailing interim phrase when the final result has not arrived', () => {
    expect(combineTranscriptSegments([], ' Paste this please. ')).toBe('Paste this please.')
  })

  test('appends trailing interim text after finalized phrases', () => {
    expect(combineTranscriptSegments(['First sentence.'], 'Second sentence.')).toBe(
      'First sentence. Second sentence.'
    )
  })

  test('does not duplicate trailing text that was already finalized', () => {
    expect(combineTranscriptSegments(['Already final.'], 'Already final.')).toBe(
      'Already final.'
    )
  })

  test('returns an empty string when every segment is empty', () => {
    expect(combineTranscriptSegments(['', '   ', '\n'])).toBe('')
  })
})

describe('hasUsableTranscript', () => {
  test('accepts text with non-whitespace content', () => {
    expect(hasUsableTranscript(' Dictate this. ')).toBe(true)
  })

  test('rejects empty or whitespace-only text', () => {
    expect(hasUsableTranscript('')).toBe(false)
    expect(hasUsableTranscript('   \n')).toBe(false)
  })
})
