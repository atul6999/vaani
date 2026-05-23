import { describe, expect, test } from 'vitest'
import { createDictationRunGuard } from '../src/shared/dictationRunGuard'

describe('createDictationRunGuard', () => {
  test('accepts one start and one stop per dictation run', () => {
    const guard = createDictationRunGuard()

    expect(guard.beginStart()).toBe(true)
    guard.markRecording()
    expect(guard.beginStop()).toBe(true)
    guard.finishStop()

    expect(guard.beginStop()).toBe(false)
  })

  test('ignores duplicate starts and duplicate stops while work is in flight', () => {
    const guard = createDictationRunGuard()

    expect(guard.beginStart()).toBe(true)
    expect(guard.beginStart()).toBe(false)
    guard.markRecording()

    expect(guard.beginStop()).toBe(true)
    expect(guard.beginStop()).toBe(false)
    guard.finishStop()
  })
})
