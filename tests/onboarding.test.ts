import { describe, expect, it } from 'vitest'
import {
  createOnboardingFlow,
  normalizeOnboardingState,
  ONBOARDING_FLOW_VERSION
} from '../src/shared/onboarding'
import { defaultOpenAISettings } from '../src/shared/config'
import type { SetupStatus } from '../src/shared/ipc'
import type { TranscriptHistoryRecord } from '../src/shared/transcriptHistory'

function setupStatus(overrides: Partial<SetupStatus>): SetupStatus {
  return {
    speechConfigured: true,
    speechProvider: 'openai',
    transcriptionModel: 'gpt-4o-mini-transcribe',
    speechLanguage: 'en',
    microphoneStatus: 'granted',
    accessibilityTrusted: true,
    openAISettings: {
      ...defaultOpenAISettings(),
      apiKeyConfigured: true,
      apiKeyStorage: 'safeStorage'
    },
    ...overrides
  }
}

function historyRecord(): TranscriptHistoryRecord {
  return {
    id: 'record-1',
    createdAt: '2026-05-11T10:00:00.000Z',
    transcript: 'hello world',
    model: 'gpt-4o-mini-transcribe',
    language: 'en',
    audioByteLength: 1200
  }
}

describe('onboarding flow', () => {
  it('starts with permissions when microphone and accessibility are missing', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({
        microphoneStatus: 'denied',
        accessibilityTrusted: false
      }),
      history: [],
      state: normalizeOnboardingState({})
    })

    expect(flow.shouldShow).toBe(true)
    expect(flow.activeStep?.id).toBe('permissions')
    expect(flow.steps.map((step) => [step.id, step.complete])).toEqual([
      ['permissions', false],
      ['openai', true],
      ['model', false],
      ['shortcut', false]
    ])
    expect(flow.activeStep?.title).toBe('Give Vaani access')
    expect(flow.activeStep?.detail).toBe(
      'Turn on microphone and paste access so dictation works wherever you type.'
    )
  })

  it('moves to OpenAI setup when permissions are ready but key is missing', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({
        speechConfigured: false,
        openAISettings: {
          ...defaultOpenAISettings(),
          apiKeyConfigured: false,
          apiKeyStorage: 'none'
        }
      }),
      history: [],
      state: normalizeOnboardingState({})
    })

    expect(flow.activeStep?.id).toBe('openai')
    expect(flow.activeStep?.title).toBe('Connect cloud transcription')
  })

  it('moves to model selection after cloud setup until the user picks a model', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({}),
      history: [],
      state: normalizeOnboardingState({})
    })

    expect(flow.activeStep?.id).toBe('model')
    expect(flow.steps.map((step) => [step.id, step.complete])).toEqual([
      ['permissions', true],
      ['openai', true],
      ['model', false],
      ['shortcut', false]
    ])
  })

  it('moves to shortcut testing once a model has been selected', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({}),
      history: [],
      state: normalizeOnboardingState({ modelSelected: true })
    })

    expect(flow.activeStep?.id).toBe('shortcut')
    expect(flow.steps.map((step) => [step.id, step.complete])).toEqual([
      ['permissions', true],
      ['openai', true],
      ['model', true],
      ['shortcut', false]
    ])
  })

  it('marks onboarding complete after first dictation', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({}),
      history: [historyRecord()],
      state: normalizeOnboardingState({ modelSelected: true })
    })

    expect(flow.shouldShow).toBe(false)
    expect(flow.activeStep).toBeUndefined()
    expect(flow.steps.every((step) => step.complete)).toBe(true)
    expect(flow.steps.at(-1)?.title).toBe('Try your shortcut')
  })

  it('never shows once the install onboarding has been completed', () => {
    const flow = createOnboardingFlow({
      status: setupStatus({
        microphoneStatus: 'denied',
        accessibilityTrusted: false
      }),
      history: [],
      state: normalizeOnboardingState({
        completed: true,
        completedAt: '2026-05-12T01:00:00.000Z',
        version: ONBOARDING_FLOW_VERSION
      })
    })

    expect(flow.shouldShow).toBe(false)
    expect(flow.activeStep?.id).toBe('permissions')
  })

  it('normalizes persisted onboarding config for the current flow version', () => {
    expect(
      normalizeOnboardingState({
        completed: true,
        completedAt: '2026-05-12T01:00:00.000Z',
      dismissed: true,
      modelSelected: true,
      version: 999
    })
    ).toEqual({
      completed: true,
      completedAt: '2026-05-12T01:00:00.000Z',
      dismissed: true,
      modelSelected: true,
      version: ONBOARDING_FLOW_VERSION
    })
  })
})
