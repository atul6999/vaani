import { describe, expect, it } from 'vitest'
import { LOG_EVENTS } from '../src/shared/loggingEvents'

describe('logging events', () => {
  it('uses provider-neutral transcription and audio event names', () => {
    expect(LOG_EVENTS.audioRecordingStarted).toBe('audio.recording.started')
    expect(LOG_EVENTS.audioRecordingStopped).toBe('audio.recording.stopped')
    expect(LOG_EVENTS.audioRecordingCancelled).toBe('audio.recording.cancelled')
    expect(LOG_EVENTS.transcriptionRequested).toBe('transcription.requested')
    expect(LOG_EVENTS.transcriptionResult).toBe('transcription.result')
    expect(LOG_EVENTS.transcriptionFailed).toBe('transcription.failed')
    expect(LOG_EVENTS.cloudPreflightSkipped).toBe('transcription.cloud.preflight.skipped')
    expect(LOG_EVENTS.localPreflightSkipped).toBe('transcription.local.preflight.skipped')
  })
})
