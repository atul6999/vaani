import { DEFAULT_DICTATION_PREFERENCES } from './config'

export interface ShortcutConfig {
  accelerator: string
  label: string
}

export interface ShortcutKeyboardEventLike {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
}

const DISPLAY_KEY_ALIASES: Record<string, string> = {
  alt: 'Option',
  cmd: 'Command',
  command: 'Command',
  control: 'Control',
  ctrl: 'Control',
  meta: 'Command',
  option: 'Option',
  shift: 'Shift',
  space: 'Space',
  spacebar: 'Space'
}

const ACCELERATOR_KEY_ALIASES: Record<string, string> = {
  command: 'Command',
  control: 'Control',
  option: 'Alt',
  shift: 'Shift',
  space: 'Space'
}

const MODIFIER_LABELS = ['Command', 'Control', 'Option', 'Shift']

export function shortcutKeycaps(shortcut: string): string[] {
  return shortcut
    .split('+')
    .map((part) => normalizeDisplayKey(part))
    .filter(Boolean)
}

export function shortcutLabelToAccelerator(shortcut: string): string | undefined {
  const keys = shortcutKeycaps(shortcut)
  const mainKey = shortcutMainKey(shortcut)
  if (!mainKey || !hasModifier(keys)) {
    return undefined
  }

  const orderedKeys = [
    ...MODIFIER_LABELS.filter((modifier) => keys.includes(modifier)),
    mainKey
  ]
  return orderedKeys
    .map((key) => ACCELERATOR_KEY_ALIASES[key.toLowerCase()] ?? key)
    .join('+')
}

export function shortcutMainKey(shortcut: string): string | undefined {
  return shortcutKeycaps(shortcut).find((key) => !MODIFIER_LABELS.includes(key))
}

export function activeModeShortcut(
  modes: Array<{ shortcut?: string }>
): ShortcutConfig {
  const label = modes.find((mode) => mode.shortcut?.trim())?.shortcut?.trim()
  const accelerator = label ? shortcutLabelToAccelerator(label) : undefined
  if (label && accelerator) {
    return { accelerator, label }
  }

  return {
    accelerator: DEFAULT_DICTATION_PREFERENCES.shortcut,
    label: DEFAULT_DICTATION_PREFERENCES.shortcutLabel
  }
}

export function shortcutFromKeyboardEvent(
  event: ShortcutKeyboardEventLike
): string | undefined {
  const mainKey = normalizeEventMainKey(event.key)
  if (
    !mainKey ||
    MODIFIER_LABELS.includes(mainKey) ||
    (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey)
  ) {
    return undefined
  }

  const keys = [
    event.metaKey ? 'Command' : undefined,
    event.ctrlKey ? 'Control' : undefined,
    event.altKey ? 'Option' : undefined,
    event.shiftKey ? 'Shift' : undefined,
    mainKey
  ].filter((key): key is string => Boolean(key))

  return keys.join(' + ')
}

function hasModifier(keys: string[]): boolean {
  return keys.some((key) => MODIFIER_LABELS.includes(key))
}

function normalizeDisplayKey(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''

  const alias = DISPLAY_KEY_ALIASES[trimmed.toLowerCase()]
  if (alias) return alias

  if (trimmed.length === 1) {
    return trimmed.toUpperCase()
  }

  return trimmed
}

function normalizeEventMainKey(key: string): string | undefined {
  if (key === ' ') return 'Space'

  const normalized = normalizeDisplayKey(key)
  if (!normalized) return undefined

  if (normalized.startsWith('Arrow')) {
    return normalized.replace('Arrow', '')
  }

  return normalized
}
