import { hasUsableTranscript } from '../shared/transcript'
import type { PasteResult } from '../shared/ipc'

export interface ClipboardPort {
  readText(): string
  writeText(text: string): void
}

export interface PastePorts {
  clipboard: ClipboardPort
  sendPasteKeystroke(): Promise<void>
  delayAfterPaste?: () => Promise<void>
}

function defaultDelayAfterPaste(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 200)
  })
}

export async function pasteTextPreservingClipboard(
  text: string,
  ports: PastePorts
): Promise<PasteResult> {
  if (!hasUsableTranscript(text)) {
    return { status: 'empty' }
  }

  const previousText = ports.clipboard.readText()
  ports.clipboard.writeText(text.trim())

  try {
    await ports.sendPasteKeystroke()
    await (ports.delayAfterPaste ?? defaultDelayAfterPaste)()
    return { status: 'pasted' }
  } finally {
    ports.clipboard.writeText(previousText)
  }
}
