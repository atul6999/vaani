export const DEFAULT_SILENCE_AUTO_STOP_MS = 5000

export interface SilenceAutoStopInput {
  isRecording: boolean
  isAudioDetected: boolean
  lastVoiceAtMs: number
  nowMs: number
  silenceMs?: number
}

export function shouldAutoStopForSilence({
  isRecording,
  isAudioDetected,
  lastVoiceAtMs,
  nowMs,
  silenceMs = DEFAULT_SILENCE_AUTO_STOP_MS
}: SilenceAutoStopInput): boolean {
  if (!isRecording || isAudioDetected) return false
  if (lastVoiceAtMs <= 0) return false
  return nowMs - lastVoiceAtMs >= silenceMs
}
