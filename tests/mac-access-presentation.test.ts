import { describe, expect, it } from 'vitest'
import { macAccessRows } from '../src/shared/macAccessPresentation'

describe('mac access presentation', () => {
  it('presents granted permissions as allowed', () => {
    expect(
      macAccessRows({
        accessibilityTrusted: true,
        launchAtLogin: true,
        microphoneGranted: true
      })
    ).toMatchObject([
      {
        id: 'microphone',
        title: 'Microphone',
        statusLabel: 'Allowed',
        complete: true,
        actionLabel: undefined
      },
      {
        id: 'paste-access',
        title: 'Paste access',
        statusLabel: 'Allowed',
        complete: true,
        actionLabel: undefined
      },
      {
        id: 'launch-login',
        title: 'Launch at login',
        statusLabel: 'On',
        complete: true,
        actionLabel: undefined
      }
    ])
  })

  it('keeps blocked permissions actionable', () => {
    expect(
      macAccessRows({
        accessibilityTrusted: false,
        launchAtLogin: false,
        microphoneGranted: false
      })
    ).toMatchObject([
      {
        id: 'microphone',
        statusLabel: 'Needed',
        complete: false,
        actionLabel: 'Allow'
      },
      {
        id: 'paste-access',
        statusLabel: 'Needed',
        complete: false,
        actionLabel: 'Open'
      },
      {
        id: 'launch-login',
        statusLabel: 'Off',
        complete: false,
        actionLabel: undefined
      }
    ])
  })
})
