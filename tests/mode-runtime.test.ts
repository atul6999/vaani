import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTATION_MODE } from '../src/shared/dictationModes'
import { runtimeSelectionForMode } from '../src/shared/modeRuntime'

describe('mode runtime selection', () => {
  it('maps OpenAI catalog models to cloud transcription settings', () => {
    expect(
      runtimeSelectionForMode({
        ...DEFAULT_DICTATION_MODE,
        voiceModelId: 'openai-gpt-4o-transcribe',
        language: 'hi'
      })
    ).toEqual({
      engineId: 'openai-cloud',
      transcriptionModel: 'gpt-4o-transcribe',
      language: 'hi'
    })
  })

  it('falls back to cloud transcription when a saved model id was removed', () => {
    expect(
      runtimeSelectionForMode({
        ...DEFAULT_DICTATION_MODE,
        voiceModelId: 'whisper-pro'
      })
    ).toEqual({
      engineId: 'openai-cloud',
      language: DEFAULT_DICTATION_MODE.language
    })
  })

  it('routes Parakeet models to the local Parakeet engine', () => {
    expect(
      runtimeSelectionForMode({
        ...DEFAULT_DICTATION_MODE,
        voiceModelId: 'parakeet-v2'
      })
    ).toMatchObject({ engineId: 'local-parakeet' })
  })

  it('routes local Whisper models to the local Whisper engine', () => {
    expect(
      runtimeSelectionForMode({
        ...DEFAULT_DICTATION_MODE,
        voiceModelId: 'whisper-small-multilingual-q5_1',
        language: 'en'
      })
    ).toEqual({
      engineId: 'local-whisper',
      language: 'en'
    })
  })

  it('does not route local language models through voice transcription engines', () => {
    expect(
      runtimeSelectionForMode({
        ...DEFAULT_DICTATION_MODE,
        voiceModelId: 'mistral-7b-v0.1'
      })
    ).toEqual({
      engineId: 'openai-cloud',
      language: DEFAULT_DICTATION_MODE.language
    })
  })
})
