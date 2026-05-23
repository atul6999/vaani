export interface VocabularyRule {
  id: string
  phrase: string
  replacement: string
  enabled: boolean
}

export interface SnippetRule {
  id: string
  trigger: string
  text: string
  enabled: boolean
}

export interface VocabularySettings {
  rules: VocabularyRule[]
  snippets: SnippetRule[]
}

export function defaultVocabularySettings(): VocabularySettings {
  return { rules: [], snippets: [] }
}

export function normalizeVocabularySettings(value: Partial<VocabularySettings>): VocabularySettings {
  return {
    rules: (value.rules ?? []).map(normalizeVocabularyRule).filter(isUsableVocabularyRule),
    snippets: (value.snippets ?? []).map(normalizeSnippet).filter(isUsableSnippet)
  }
}

export function applyVocabulary(text: string, settings: VocabularySettings): string {
  const normalized = normalizeVocabularySettings(settings)
  const withVocabulary = normalized.rules.reduce((nextText, rule) => {
    if (!rule.enabled) return nextText
    return replacePhrase(nextText, rule.phrase, rule.replacement)
  }, text)

  return normalized.snippets.reduce((nextText, snippet) => {
    if (!snippet.enabled) return nextText
    return expandSnippet(nextText, snippet)
  }, withVocabulary)
}

function normalizeVocabularyRule(value: VocabularyRule): VocabularyRule {
  return {
    id: value.id.trim(),
    phrase: value.phrase.trim(),
    replacement: value.replacement.trim(),
    enabled: value.enabled
  }
}

function normalizeSnippet(value: SnippetRule): SnippetRule {
  return {
    id: value.id.trim(),
    trigger: value.trigger.trim(),
    text: value.text.trim(),
    enabled: value.enabled
  }
}

function replacePhrase(text: string, phrase: string, replacement: string): string {
  const matcher = phraseMatcher(phrase)
  if (!matcher) return text
  return text.replace(matcher, (_match, prefix: string) => `${prefix}${replacement}`)
}

function phraseMatcher(phrase: string): RegExp | null {
  const pattern = phrase
    .trim()
    .split(/\s+/)
    .map(escapeRegExp)
    .join('\\s+')
  if (!pattern) return null

  return new RegExp(`(^|[\\s([{])(${pattern})(?=$|[\\s.,!?;:)])`, 'gi')
}

function expandSnippet(text: string, snippet: SnippetRule): string {
  return snippetTriggerAliases(snippet.trigger).reduce(
    (nextText, alias) => replaceSnippetAlias(nextText, alias, snippet.text),
    text
  )
}

function snippetTriggerAliases(trigger: string): string[] {
  const normalizedTrigger = trigger.trim()
  const spokenTrigger = normalizedTrigger
    .replace(/^\//, '')
    .replace(/[-_]+/g, ' ')
    .trim()

  const aliases = [normalizedTrigger]
  if (spokenTrigger) {
    aliases.push(
      `slash ${spokenTrigger}`,
      `forward slash ${spokenTrigger}`,
      `snippet ${spokenTrigger}`,
      `insert snippet ${spokenTrigger}`
    )
  }

  return Array.from(new Set(aliases)).sort((left, right) => right.length - left.length)
}

function replaceSnippetAlias(text: string, alias: string, replacement: string): string {
  const pattern = snippetAliasPattern(alias)
  if (!pattern) return text

  const matcher = new RegExp(`(^|[\\s([{])(${pattern})([.,!?;:]?)(?=$|[\\s.,!?;:)])`, 'gi')
  return text.replace(
    matcher,
    (_match, prefix: string, _alias: string, suffix: string) =>
      `${prefix}${replacement}${snippetSuffix(replacement, suffix)}`
  )
}

function snippetAliasPattern(alias: string): string {
  return alias.trim().split(/\s+/).map(spokenSnippetTokenPattern).join('\\s+')
}

function spokenSnippetTokenPattern(token: string): string {
  switch (token.toLowerCase()) {
    case 'hey':
      return '(?:hey|hay|a)'
    default:
      return escapeRegExp(token)
  }
}

function snippetSuffix(replacement: string, suffix: string): string {
  if (!suffix) return ''
  if (/[.,!?;:]$/.test(replacement.trim())) return ''
  return suffix
}

function isUsableVocabularyRule(value: VocabularyRule): boolean {
  return Boolean(value.id.trim() && value.phrase.trim() && value.replacement.trim())
}

function isUsableSnippet(value: SnippetRule): boolean {
  return Boolean(value.id.trim() && value.trigger.trim() && value.text.trim())
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
