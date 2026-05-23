import type { VoicePocApi } from '../shared/ipc'

declare global {
  interface Window {
    voicePoc?: VoicePocApi
  }
}

export {}
