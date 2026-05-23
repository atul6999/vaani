import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { app } from 'electron'
import {
  sortTranscriptHistory,
  type TranscriptHistoryInput,
  type TranscriptHistoryRecord
} from '../shared/transcriptHistory'

interface TranscriptHistoryDeps {
  id?: () => string
  now?: () => Date
}

interface TranscriptHistoryFile {
  records?: TranscriptHistoryRecord[]
}

export function transcriptHistoryPath(): string {
  return join(app.getPath('userData'), 'transcripts.json')
}

function readHistoryFile(path: string): TranscriptHistoryRecord[] {
  if (!existsSync(path)) return []

  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as TranscriptHistoryFile
    return Array.isArray(parsed.records) ? parsed.records : []
  } catch {
    return []
  }
}

function writeHistoryFile(path: string, records: TranscriptHistoryRecord[]): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify({ records }, null, 2)}\n`, 'utf8')
}

export function listTranscriptHistoryRecords(path = transcriptHistoryPath()): TranscriptHistoryRecord[] {
  return sortTranscriptHistory(readHistoryFile(path))
}

export function appendTranscriptHistoryRecord(
  path: string,
  input: TranscriptHistoryInput,
  deps: TranscriptHistoryDeps = {}
): TranscriptHistoryRecord {
  const record: TranscriptHistoryRecord = {
    id: deps.id?.() ?? randomUUID(),
    createdAt: (deps.now?.() ?? new Date()).toISOString(),
    transcript: input.transcript,
    model: input.model,
    language: input.language,
    audioByteLength: input.audioByteLength,
    audioDurationSeconds: input.audioDurationSeconds,
    usage: input.usage,
    estimatedCostUsd: input.estimatedCostUsd
  }
  const records = sortTranscriptHistory([...readHistoryFile(path), record])
  writeHistoryFile(path, records)
  return record
}

export function deleteTranscriptHistoryRecords(
  path = transcriptHistoryPath(),
  ids: string[]
): TranscriptHistoryRecord[] {
  const idsToDelete = new Set(ids)
  const records = sortTranscriptHistory(
    readHistoryFile(path).filter((record) => !idsToDelete.has(record.id))
  )
  writeHistoryFile(path, records)
  return records
}
