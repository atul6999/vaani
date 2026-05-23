import { describe, expect, test, vi } from 'vitest'
import { pasteTextPreservingClipboard } from '../src/main/paste'

function createClipboard(initialText: string) {
  let currentText = initialText
  const writes: string[] = []

  return {
    clipboard: {
      readText: vi.fn(() => currentText),
      writeText: vi.fn((nextText: string) => {
        writes.push(nextText)
        currentText = nextText
      })
    },
    get currentText() {
      return currentText
    },
    writes
  }
}

describe('pasteTextPreservingClipboard', () => {
  test('writes transcript, sends paste, and restores previous clipboard text', async () => {
    const fake = createClipboard('previous clipboard')
    const sendPasteKeystroke = vi.fn(async () => undefined)

    const result = await pasteTextPreservingClipboard('hello from voice', {
      clipboard: fake.clipboard,
      sendPasteKeystroke,
      delayAfterPaste: async () => undefined
    })

    expect(result).toEqual({ status: 'pasted' })
    expect(fake.writes).toEqual(['hello from voice', 'previous clipboard'])
    expect(sendPasteKeystroke).toHaveBeenCalledTimes(1)
    expect(fake.currentText).toBe('previous clipboard')
  })

  test('skips whitespace-only transcript without touching clipboard', async () => {
    const fake = createClipboard('previous clipboard')
    const sendPasteKeystroke = vi.fn(async () => undefined)

    const result = await pasteTextPreservingClipboard('   \n', {
      clipboard: fake.clipboard,
      sendPasteKeystroke,
      delayAfterPaste: async () => undefined
    })

    expect(result).toEqual({ status: 'empty' })
    expect(fake.clipboard.writeText).not.toHaveBeenCalled()
    expect(sendPasteKeystroke).not.toHaveBeenCalled()
    expect(fake.currentText).toBe('previous clipboard')
  })

  test('restores previous clipboard text when paste keystroke fails', async () => {
    const fake = createClipboard('previous clipboard')
    const sendPasteKeystroke = vi.fn(async () => {
      throw new Error('paste failed')
    })

    await expect(
      pasteTextPreservingClipboard('hello from voice', {
        clipboard: fake.clipboard,
        sendPasteKeystroke,
        delayAfterPaste: async () => undefined
      })
    ).rejects.toThrow('paste failed')

    expect(fake.writes).toEqual(['hello from voice', 'previous clipboard'])
    expect(fake.currentText).toBe('previous clipboard')
  })
})
