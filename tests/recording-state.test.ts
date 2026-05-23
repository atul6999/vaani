import { describe, expect, test } from 'vitest'
import { createRecordingStateMachine } from '../src/main/recording-state'

describe('createRecordingStateMachine', () => {
  test('stops on release after a hold-to-talk press', () => {
    const machine = createRecordingStateMachine({ holdThresholdMs: 300 })

    expect(machine.press(1000)).toEqual({ action: 'start' })
    expect(machine.snapshot()).toMatchObject({ isRecording: true, mode: 'pressing' })

    expect(machine.release(1400)).toEqual({ action: 'stop' })
    expect(machine.snapshot()).toMatchObject({ isRecording: false, mode: 'idle' })
  })

  test('short press enters toggle mode and second press stops', () => {
    const machine = createRecordingStateMachine({ holdThresholdMs: 300 })

    expect(machine.press(1000)).toEqual({ action: 'start' })
    expect(machine.release(1100)).toEqual({ action: 'none' })
    expect(machine.snapshot()).toMatchObject({ isRecording: true, mode: 'toggle' })

    expect(machine.press(2000)).toEqual({ action: 'stop' })
    expect(machine.snapshot()).toMatchObject({ isRecording: false, mode: 'idle' })
  })

  test('cancel stops an active recording without paste', () => {
    const machine = createRecordingStateMachine({ holdThresholdMs: 300 })

    expect(machine.press(1000)).toEqual({ action: 'start' })
    expect(machine.cancel()).toEqual({ action: 'cancel' })
    expect(machine.snapshot()).toMatchObject({ isRecording: false, mode: 'idle' })
  })

  test('cancel is a no-op when idle', () => {
    const machine = createRecordingStateMachine({ holdThresholdMs: 300 })

    expect(machine.cancel()).toEqual({ action: 'none' })
    expect(machine.snapshot()).toMatchObject({ isRecording: false, mode: 'idle' })
  })
})
