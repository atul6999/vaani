import { describe, expect, test } from 'vitest'
import {
  DEFAULT_SILENCE_AUTO_STOP_MS,
  shouldAutoStopForSilence
} from '../src/shared/silenceAutoStop'

describe('shouldAutoStopForSilence', () => {
  test('stops after the silence threshold while recording', () => {
    expect(
      shouldAutoStopForSilence({
        isRecording: true,
        isAudioDetected: false,
        lastVoiceAtMs: 1000,
        nowMs: 1000 + DEFAULT_SILENCE_AUTO_STOP_MS
      })
    ).toBe(true)
  })

  test('does not stop before the silence threshold', () => {
    expect(
      shouldAutoStopForSilence({
        isRecording: true,
        isAudioDetected: false,
        lastVoiceAtMs: 1000,
        nowMs: 5999
      })
    ).toBe(false)
  })

  test('does not stop while audio is detected', () => {
    expect(
      shouldAutoStopForSilence({
        isRecording: true,
        isAudioDetected: true,
        lastVoiceAtMs: 1000,
        nowMs: 7000
      })
    ).toBe(false)
  })

  test('does not stop before a silence baseline is established', () => {
    expect(
      shouldAutoStopForSilence({
        isRecording: true,
        isAudioDetected: false,
        lastVoiceAtMs: 0,
        nowMs: 10000
      })
    ).toBe(false)
  })
})
