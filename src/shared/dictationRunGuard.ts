export interface DictationRunGuard {
  beginStart(): boolean
  markRecording(): void
  finishStart(): void
  beginStop(): boolean
  finishStop(): void
  cancel(): void
  snapshot(): {
    isStarting: boolean
    isRecording: boolean
    isStopping: boolean
  }
}

export function createDictationRunGuard(): DictationRunGuard {
  let isStarting = false
  let isRecording = false
  let isStopping = false

  return {
    beginStart() {
      if (isStarting || isRecording || isStopping) return false
      isStarting = true
      return true
    },

    markRecording() {
      isStarting = false
      isRecording = true
    },

    finishStart() {
      isStarting = false
    },

    beginStop() {
      if (!isRecording || isStopping) return false
      isStopping = true
      return true
    },

    finishStop() {
      isStarting = false
      isRecording = false
      isStopping = false
    },

    cancel() {
      isStarting = false
      isRecording = false
      isStopping = false
    },

    snapshot() {
      return { isStarting, isRecording, isStopping }
    }
  }
}
