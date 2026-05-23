import { describe, expect, it } from 'vitest'
import { createSnippetFromHistoryRecord } from '../src/shared/historyVocabularyBridge'
import type { TranscriptHistoryRecord } from '../src/shared/transcriptHistory'
import type { VocabularySettings } from '../src/shared/vocabulary'

function historyRecord(transcript: string): TranscriptHistoryRecord {
  return {
    id: 'history-1',
    createdAt: '2026-05-13T10:00:00.000Z',
    transcript,
    model: 'gpt-4o-mini-transcribe',
    language: 'en',
    audioByteLength: 1024
  }
}

describe('history to vocabulary bridge', () => {
  it('creates an enabled snippet from a prompt history record', () => {
    const vocabulary: VocabularySettings = { rules: [], snippets: [] }

    const result = createSnippetFromHistoryRecord({
      record: historyRecord('Launch update for the hotel onboarding flow.'),
      vocabulary,
      id: () => 'snippet-history-1'
    })

    expect(result.snippet).toEqual({
      id: 'snippet-history-1',
      trigger: '/launch-update-for',
      text: 'Launch update for the hotel onboarding flow.',
      enabled: true
    })
    expect(result.vocabulary.snippets).toEqual([result.snippet])
  })

  it('keeps snippet triggers unique when history prompts start with the same words', () => {
    const vocabulary: VocabularySettings = {
      rules: [],
      snippets: [
        {
          id: 'existing',
          trigger: '/launch-update-for',
          text: 'Existing launch snippet',
          enabled: true
        }
      ]
    }

    const result = createSnippetFromHistoryRecord({
      record: historyRecord('Launch update for the CRM rollout.'),
      vocabulary,
      id: () => 'snippet-history-2'
    })

    expect(result.snippet.trigger).toBe('/launch-update-for-2')
    expect(result.vocabulary.snippets.map((snippet) => snippet.trigger)).toEqual([
      '/launch-update-for',
      '/launch-update-for-2'
    ])
  })

  it('falls back to a prompt trigger for transcripts without slug words', () => {
    const result = createSnippetFromHistoryRecord({
      record: historyRecord('...'),
      vocabulary: { rules: [], snippets: [] },
      id: () => 'snippet-history-3'
    })

    expect(result.snippet.trigger).toBe('/prompt')
    expect(result.snippet.text).toBe('...')
  })
})
