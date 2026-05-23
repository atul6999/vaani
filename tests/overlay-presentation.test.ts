import { describe, expect, it } from 'vitest'
import { overlayPresentation } from '../src/shared/overlayPresentation'

describe('overlay presentation', () => {
  it('describes active listening with audio state', () => {
    expect(overlayPresentation('listening', { isAudioDetected: true })).toMatchObject({
      title: 'Listening',
      subtitle: 'Audio detected',
      tone: 'live'
    })
    expect(overlayPresentation('listening', { isAudioDetected: false }).subtitle).toBe('Speak now')
  })

  it('uses direct action labels for terminal states', () => {
    expect(overlayPresentation('processing', { isAudioDetected: false })).toMatchObject({
      title: 'Processing',
      subtitle: 'Transcribing'
    })
    expect(overlayPresentation('error', { isAudioDetected: false }).subtitle).toBe('Check setup')
  })
})
