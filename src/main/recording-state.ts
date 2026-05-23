export type RecordingMode = 'idle' | 'pressing' | 'toggle'
export type RecordingAction = 'start' | 'stop' | 'cancel' | 'none'

export interface RecordingStateSnapshot {
  isRecording: boolean
  mode: RecordingMode
}

export interface RecordingStateMachine {
  press(nowMs?: number): { action: RecordingAction }
  release(nowMs?: number): { action: RecordingAction }
  cancel(): { action: RecordingAction }
  snapshot(): RecordingStateSnapshot
}

export interface RecordingStateOptions {
  holdThresholdMs: number
}

export function createRecordingStateMachine(
  options: RecordingStateOptions
): RecordingStateMachine {
  let isRecording = false
  let mode: RecordingMode = 'idle'
  let keyDownAt = 0

  function stop(): { action: RecordingAction } {
    isRecording = false
    mode = 'idle'
    keyDownAt = 0
    return { action: 'stop' }
  }

  return {
    press(nowMs = Date.now()) {
      if (isRecording) {
        return stop()
      }

      isRecording = true
      mode = 'pressing'
      keyDownAt = nowMs
      return { action: 'start' }
    },

    release(nowMs = Date.now()) {
      if (!isRecording || mode !== 'pressing') {
        return { action: 'none' }
      }

      const heldForMs = nowMs - keyDownAt
      if (heldForMs >= options.holdThresholdMs) {
        return stop()
      }

      mode = 'toggle'
      return { action: 'none' }
    },

    cancel() {
      if (!isRecording) {
        return { action: 'none' }
      }

      isRecording = false
      mode = 'idle'
      keyDownAt = 0
      return { action: 'cancel' }
    },

    snapshot() {
      return { isRecording, mode }
    }
  }
}
