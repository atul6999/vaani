export const LOG_EVENTS = {
  audioRecordingStarted: 'audio.recording.started',
  audioRecordingStopped: 'audio.recording.stopped',
  audioRecordingCancelled: 'audio.recording.cancelled',
  transcriptionRequested: 'transcription.requested',
  transcriptionResult: 'transcription.result',
  transcriptionFailed: 'transcription.failed',
  cloudPreflightRequested: 'openai.connection.preflight.requested',
  cloudPreflightOk: 'openai.connection.preflight.ok',
  cloudPreflightFailed: 'openai.connection.preflight.failed',
  cloudPreflightSkipped: 'transcription.cloud.preflight.skipped',
  localPreflightSkipped: 'transcription.local.preflight.skipped'
} as const
