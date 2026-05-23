export type DictationPreset = 'general' | 'email' | 'message' | 'notes'

export interface DictationMode {
  id: 'default'
  name: string
  preset: DictationPreset
  language: string
  voiceModelId: string
  autoPaste: boolean
  autoCapitalize: boolean
  shortcut: string
}

export interface DictationModeUpdate {
  id?: unknown
  name?: unknown
  preset?: unknown
  language?: unknown
  voiceModelId?: unknown
  autoPaste?: unknown
  autoCapitalize?: unknown
  shortcut?: unknown
}

export const DEFAULT_DICTATION_MODE: DictationMode = {
  id: 'default',
  name: 'Default',
  preset: 'general',
  language: 'en',
  voiceModelId: 'openai-gpt-4o-mini-transcribe',
  autoPaste: true,
  autoCapitalize: true,
  shortcut: 'Option + Space'
}

export function defaultDictationModes(): DictationMode[] {
  return [DEFAULT_DICTATION_MODE]
}

export function normalizeDictationMode(
  update: DictationModeUpdate = {},
  fallback: DictationMode = DEFAULT_DICTATION_MODE
): DictationMode {
  return {
    id: 'default',
    name: cleanString(update.name, fallback.name),
    preset: isDictationPreset(update.preset) ? update.preset : fallback.preset,
    language: cleanString(update.language, fallback.language),
    voiceModelId: cleanString(update.voiceModelId, fallback.voiceModelId),
    autoPaste: typeof update.autoPaste === 'boolean' ? update.autoPaste : fallback.autoPaste,
    autoCapitalize:
      typeof update.autoCapitalize === 'boolean'
        ? update.autoCapitalize
        : fallback.autoCapitalize,
    shortcut: cleanString(update.shortcut, fallback.shortcut)
  }
}

function cleanString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function isDictationPreset(value: unknown): value is DictationPreset {
  return value === 'general' || value === 'email' || value === 'message' || value === 'notes'
}
