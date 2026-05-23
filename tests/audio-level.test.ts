import { describe, expect, test } from 'vitest'
import { calculateAudioLevel, createLevelBars } from '../src/shared/audioLevel'

describe('calculateAudioLevel', () => {
  test('returns zero for centered silence samples', () => {
    const samples = new Uint8Array([128, 128, 128, 128])

    expect(calculateAudioLevel(samples)).toBe(0)
  })

  test('returns a high level for strong waveform movement', () => {
    const samples = new Uint8Array([0, 255, 0, 255])

    expect(calculateAudioLevel(samples)).toBeGreaterThan(0.9)
  })

  test('suppresses tiny noise under the noise floor', () => {
    const samples = new Uint8Array([127, 128, 129, 128])

    expect(calculateAudioLevel(samples)).toBe(0)
  })
})

describe('createLevelBars', () => {
  test('keeps bars quiet at zero level', () => {
    expect(createLevelBars(0, 4)).toEqual([0.12, 0.12, 0.12, 0.12])
  })

  test('creates taller center bars as level rises', () => {
    expect(createLevelBars(0.75, 5)).toEqual([0.45, 0.82, 1, 0.82, 0.45])
  })
})
