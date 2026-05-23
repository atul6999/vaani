import type { TranscriptHistoryRecord } from './transcriptHistory'
import type { SnippetRule, VocabularySettings } from './vocabulary'

interface CreateSnippetFromHistoryRecordInput {
  record: TranscriptHistoryRecord
  vocabulary: VocabularySettings
  id?: () => string
}

interface CreateSnippetFromHistoryRecordResult {
  snippet: SnippetRule
  vocabulary: VocabularySettings
}

function defaultSnippetId(): string {
  return `snippet-${Date.now()}`
}

function snippetTriggerBase(text: string): string {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? []
  const slug = words.slice(0, 3).join('-')
  return `/${slug || 'prompt'}`
}

function uniqueSnippetTrigger(baseTrigger: string, vocabulary: VocabularySettings): string {
  const usedTriggers = new Set(vocabulary.snippets.map((snippet) => snippet.trigger.toLowerCase()))
  let nextTrigger = baseTrigger
  let suffix = 2

  while (usedTriggers.has(nextTrigger.toLowerCase())) {
    nextTrigger = `${baseTrigger}-${suffix}`
    suffix += 1
  }

  return nextTrigger
}

export function createSnippetFromHistoryRecord({
  record,
  vocabulary,
  id = defaultSnippetId
}: CreateSnippetFromHistoryRecordInput): CreateSnippetFromHistoryRecordResult {
  const snippet: SnippetRule = {
    id: id(),
    trigger: uniqueSnippetTrigger(snippetTriggerBase(record.transcript), vocabulary),
    text: record.transcript.trim(),
    enabled: true
  }

  return {
    snippet,
    vocabulary: {
      ...vocabulary,
      snippets: [...vocabulary.snippets, snippet]
    }
  }
}
