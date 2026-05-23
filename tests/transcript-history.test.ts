import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import {
  appendTranscriptHistoryRecord,
  deleteTranscriptHistoryRecords,
  listTranscriptHistoryRecords
} from '../src/main/transcript-history'
import {
  filterTranscriptHistory,
  summarizeTranscriptHistory
} from '../src/shared/transcriptHistory'

let tempDir: string | undefined

function historyPath(): string {
  tempDir = mkdtempSync(join(tmpdir(), 'voice-history-'))
  return join(tempDir, 'transcripts.json')
}

afterEach(() => {
  if (tempDir) {
    rmSync(tempDir, { force: true, recursive: true })
  }
  tempDir = undefined
})

describe('transcript history', () => {
  test('stores transcripts locally and lists newest first', () => {
    const path = historyPath()

    appendTranscriptHistoryRecord(
      path,
      {
        transcript: 'first note',
        model: 'gpt-4o-mini-transcribe',
        language: 'en',
        audioByteLength: 100,
        audioDurationSeconds: 2.5,
        usage: {
          type: 'tokens',
          input_tokens: 100,
          output_tokens: 20,
          total_tokens: 120
        },
        estimatedCostUsd: 0.000225
      },
      { id: () => 'first', now: () => new Date('2026-05-11T10:00:00.000Z') }
    )
    appendTranscriptHistoryRecord(
      path,
      {
        transcript: 'second note',
        model: 'gpt-4o-mini-transcribe',
        language: 'en',
        audioByteLength: 200,
        usage: {
          type: 'tokens',
          input_tokens: 200,
          output_tokens: 40,
          total_tokens: 240
        },
        estimatedCostUsd: 0.00045
      },
      { id: () => 'second', now: () => new Date('2026-05-11T10:01:00.000Z') }
    )

    const records = listTranscriptHistoryRecords(path)
    expect(records.map((record) => record.id)).toEqual(['second', 'first'])
    expect(records[0]).toMatchObject({
      usage: {
        type: 'tokens',
        input_tokens: 200,
        output_tokens: 40,
        total_tokens: 240
      },
      estimatedCostUsd: 0.00045
    })
    expect(records[1]).toMatchObject({
      audioDurationSeconds: 2.5
    })
  })

  test('deletes selected transcript records', () => {
    const path = historyPath()
    appendTranscriptHistoryRecord(
      path,
      {
        transcript: 'first note',
        model: 'gpt-4o-mini-transcribe',
        language: 'en',
        audioByteLength: 100
      },
      { id: () => 'first', now: () => new Date('2026-05-11T10:00:00.000Z') }
    )
    appendTranscriptHistoryRecord(
      path,
      {
        transcript: 'second note',
        model: 'gpt-4o-mini-transcribe',
        language: 'en',
        audioByteLength: 200
      },
      { id: () => 'second', now: () => new Date('2026-05-11T10:01:00.000Z') }
    )

    expect(deleteTranscriptHistoryRecords(path, ['first']).map((record) => record.id)).toEqual([
      'second'
    ])
    expect(listTranscriptHistoryRecords(path).map((record) => record.id)).toEqual(['second'])
  })
})

describe('transcript history helpers', () => {
  const records = [
    {
      id: 'first',
      createdAt: '2026-05-11T10:00:00.000Z',
      transcript: 'send the launch note',
      model: 'gpt-4o-mini-transcribe',
      language: 'en',
      audioByteLength: 1024,
      usage: { type: 'tokens' as const, total_tokens: 120 },
      estimatedCostUsd: 0.001
    },
    {
      id: 'second',
      createdAt: '2026-05-11T10:01:00.000Z',
      transcript: 'meeting summary',
      model: 'whisper-pro',
      language: 'hi',
      audioByteLength: 2048,
      usage: { type: 'tokens' as const, total_tokens: 80 },
      estimatedCostUsd: 0
    }
  ]

  test('filters by transcript, model, or language', () => {
    expect(filterTranscriptHistory(records, 'launch').map((record) => record.id)).toEqual(['first'])
    expect(filterTranscriptHistory(records, 'whisper').map((record) => record.id)).toEqual([
      'second'
    ])
    expect(filterTranscriptHistory(records, 'hi').map((record) => record.id)).toEqual(['second'])
  })

  test('summarizes count, tokens, cost, and audio size', () => {
    expect(summarizeTranscriptHistory(records)).toEqual({
      count: 2,
      tokens: 200,
      costUsd: 0.001,
      audioBytes: 3072
    })
  })
})
