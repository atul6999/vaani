import { describe, expect, it } from 'vitest'
import {
  activeModeShortcut,
  shortcutMainKey,
  shortcutFromKeyboardEvent,
  shortcutLabelToAccelerator
} from '../src/shared/shortcut'

describe('shortcut helpers', () => {
  it('converts profile shortcut labels to Electron accelerators', () => {
    expect(shortcutLabelToAccelerator('Option + Space')).toBe('Alt+Space')
    expect(shortcutLabelToAccelerator('Command + Shift + D')).toBe('Command+Shift+D')
    expect(shortcutLabelToAccelerator('Control + Option + K')).toBe('Control+Alt+K')
    expect(shortcutMainKey('Command + Shift + D')).toBe('D')
  })

  it('falls back to the default accelerator when the profile shortcut is invalid', () => {
    expect(activeModeShortcut([{ shortcut: 'Option' }])).toEqual({
      accelerator: 'Alt+Space',
      label: 'Option + Space'
    })
    expect(shortcutLabelToAccelerator('D')).toBeUndefined()
  })

  it('uses the first active mode shortcut as the global capture accelerator', () => {
    expect(activeModeShortcut([{ shortcut: 'Command + Shift + D' }])).toEqual({
      accelerator: 'Command+Shift+D',
      label: 'Command + Shift + D'
    })
  })

  it('captures a keyboard event as a profile shortcut label', () => {
    expect(
      shortcutFromKeyboardEvent({
        key: 'd',
        metaKey: true,
        ctrlKey: false,
        altKey: false,
        shiftKey: true
      })
    ).toBe('Command + Shift + D')

    expect(
      shortcutFromKeyboardEvent({
        key: ' ',
        metaKey: false,
        ctrlKey: true,
        altKey: true,
        shiftKey: false
      })
    ).toBe('Control + Option + Space')
  })

  it('does not capture modifier-only key presses', () => {
    expect(
      shortcutFromKeyboardEvent({
        key: 'Alt',
        metaKey: false,
        ctrlKey: false,
        altKey: true,
        shiftKey: false
      })
    ).toBeUndefined()
    expect(
      shortcutFromKeyboardEvent({
        key: 'Meta',
        metaKey: true,
        ctrlKey: false,
        altKey: false,
        shiftKey: false
      })
    ).toBeUndefined()
    expect(
      shortcutFromKeyboardEvent({
        key: 'd',
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        shiftKey: false
      })
    ).toBeUndefined()
  })
})
