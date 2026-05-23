export type MacAccessRowId = 'microphone' | 'paste-access' | 'launch-login'

export interface MacAccessInput {
  accessibilityTrusted: boolean
  launchAtLogin: boolean
  microphoneGranted: boolean
}

export interface MacAccessRow {
  id: MacAccessRowId
  title: string
  detail: string
  hint: string
  statusLabel: string
  complete: boolean
  actionLabel?: string
}

export function macAccessRows(input: MacAccessInput): MacAccessRow[] {
  return [
    {
      id: 'microphone',
      title: 'Microphone',
      detail: 'Required to capture audio for dictation.',
      hint: 'Vaani only listens while dictation is active.',
      statusLabel: input.microphoneGranted ? 'Allowed' : 'Needed',
      complete: input.microphoneGranted,
      actionLabel: input.microphoneGranted ? undefined : 'Allow'
    },
    {
      id: 'paste-access',
      title: 'Paste access',
      detail: 'Required to place finished text into other apps.',
      hint: 'macOS calls this Accessibility access.',
      statusLabel: input.accessibilityTrusted ? 'Allowed' : 'Needed',
      complete: input.accessibilityTrusted,
      actionLabel: input.accessibilityTrusted ? undefined : 'Open'
    },
    {
      id: 'launch-login',
      title: 'Launch at login',
      detail: 'Start Vaani automatically when you sign in.',
      hint: 'You can turn this off anytime.',
      statusLabel: input.launchAtLogin ? 'On' : 'Off',
      complete: input.launchAtLogin,
      actionLabel: undefined
    }
  ]
}
