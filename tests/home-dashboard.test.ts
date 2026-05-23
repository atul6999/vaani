import { describe, expect, it } from 'vitest'
import { createHomeDashboard } from '../src/shared/homeDashboard'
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

function historyRecord(overrides: Partial<TranscriptHistoryRecord>): TranscriptHistoryRecord {
  return {
    id: 'record-1',
    createdAt: '2026-05-10T10:00:00.000Z',
    transcript: 'one two three four five six seven eight',
    model: 'gpt-4o-mini-transcribe',
    language: 'en',
    audioByteLength: 1024,
    usage: { type: 'duration', seconds: 4 },
    estimatedCostUsd: 0.001,
    ...overrides
  }
}

describe('home dashboard', () => {
  it('marks setup checklist items complete from current status and history', () => {
    const dashboard = createHomeDashboard({
      status: setupStatus({}),
      history: [historyRecord({})],
      now: new Date('2026-05-11T10:00:00.000Z')
    })

    expect(dashboard.checklist.map((item) => [item.id, item.complete])).toEqual([
      ['api-key', true],
      ['microphone', true],
      ['accessibility', true],
      ['first-dictation', true]
    ])
    expect(dashboard.checklist.map((item) => item.label)).toEqual([
      'Voice connected',
      'Microphone ready',
      'Paste access ready',
      'First dictation complete'
    ])
  })

  it('keeps missing setup steps visible before the app is ready', () => {
    const dashboard = createHomeDashboard({
      status: setupStatus({
        speechConfigured: false,
        microphoneStatus: 'denied',
        accessibilityTrusted: false,
        openAISettings: {
          ...defaultOpenAISettings(),
          apiKeyConfigured: false,
          apiKeyStorage: 'none'
        }
      }),
      history: [],
      now: new Date('2026-05-11T10:00:00.000Z')
    })

    expect(dashboard.ready).toBe(false)
    expect(dashboard.checklist.filter((item) => item.complete)).toHaveLength(0)
  })

  it('summarizes weekly dictation usage', () => {
    const dashboard = createHomeDashboard({
      status: setupStatus({}),
      history: [
        historyRecord({
          transcript: 'one two three four five six seven eight',
          createdAt: '2026-05-10T10:00:00.000Z',
          usage: { type: 'duration', seconds: 4 }
        }),
        historyRecord({
          id: 'record-2',
          transcript: 'old words should not count weekly',
          createdAt: '2026-04-20T10:00:00.000Z',
          usage: { type: 'duration', seconds: 5 }
        })
      ],
      now: new Date('2026-05-11T10:00:00.000Z')
    })

    expect(dashboard.stats).toEqual([
      { label: 'Average speed', value: '93 WPM' },
      { label: 'Words captured', value: '8' },
      { label: 'Saved prompts', value: '2' },
      { label: 'Time saved', value: '<1 min' }
    ])
  })

  it('uses captured audio duration for local model WPM', () => {
    const dashboard = createHomeDashboard({
      status: setupStatus({}),
      history: [
        historyRecord({
          model: 'parakeet-v2',
          transcript: 'one two three four five six',
          audioDurationSeconds: 3,
          usage: undefined
        })
      ],
      now: new Date('2026-05-11T10:00:00.000Z')
    })

    expect(dashboard.stats[0]).toEqual({ label: 'Average speed', value: '120 WPM' })
  })

  it('estimates local Parakeet WPM from stored wav size when older records have no duration', () => {
    const dashboard = createHomeDashboard({
      status: setupStatus({}),
      history: [
        historyRecord({
          model: 'parakeet-v2',
          transcript: 'one two three four five six',
          audioByteLength: 44 + 48_000 * 2 * 3,
          usage: undefined
        })
      ],
      now: new Date('2026-05-11T10:00:00.000Z')
    })

    expect(dashboard.stats[0]).toEqual({ label: 'Average speed', value: '120 WPM' })
  })
})
