import { describe, expect, it } from 'vitest'
import { DICTATION_EVENTS, IPC_CHANNELS } from '../src/shared/ipcChannels'

describe('IPC channel constants', () => {
  it('declares the stable voice IPC channel names in one place', () => {
    expect(IPC_CHANNELS).toMatchObject({
      getSetupStatus: 'voice:get-setup-status',
      saveOpenAISettings: 'voice:save-openai-settings',
      transcribeAudio: 'voice:transcribe-audio',
      pasteTranscript: 'voice:paste-transcript',
      hideOverlay: 'voice:hide-overlay'
    })
  })

  it('keeps voice IPC channel values unique', () => {
    const values = Object.values(IPC_CHANNELS)

    expect(new Set(values).size).toBe(values.length)
  })

  it('declares renderer dictation event channel names in one place', () => {
    expect(DICTATION_EVENTS).toEqual({
      start: 'dictation:start',
      stop: 'dictation:stop',
      cancel: 'dictation:cancel'
    })
  })
})
