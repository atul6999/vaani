export type ReleaseChecklistStatus =
  | 'implemented'
  | 'needs-packaging'
  | 'needs-assets'
  | 'needs-credentials'
  | 'decision-documented'

export interface MacOSReleaseChecklistItem {
  id: string
  label: string
  status: ReleaseChecklistStatus
}

export const MACOS_RELEASE_CHECKLIST: MacOSReleaseChecklistItem[] = [
  {
    id: 'app-icon',
    label: 'Create production .icns icon set',
    status: 'implemented'
  },
  {
    id: 'launch-at-login',
    label: 'Expose launch-at-login preference',
    status: 'implemented'
  },
  {
    id: 'menu-bar',
    label: 'Keep utility alive from the menu bar',
    status: 'implemented'
  },
  {
    id: 'unsigned-dmg',
    label: 'Build an unsigned local .dmg for macOS testing',
    status: 'implemented'
  },
  {
    id: 'local-runtimes',
    label: 'Document local runtime bundling policy',
    status: 'decision-documented'
  },
  {
    id: 'signing-notarization',
    label: 'Sign and notarize macOS builds',
    status: 'needs-credentials'
  }
]

export function releaseChecklistById(id: string): MacOSReleaseChecklistItem | undefined {
  return MACOS_RELEASE_CHECKLIST.find((item) => item.id === id)
}
