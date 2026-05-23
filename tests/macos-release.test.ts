import { describe, expect, it } from 'vitest'
import { MACOS_RELEASE_CHECKLIST, releaseChecklistById } from '../src/shared/macosRelease'

describe('macOS release checklist', () => {
  it('tracks the release polish work that cannot be faked in dev', () => {
    expect(MACOS_RELEASE_CHECKLIST.map((item) => item.id)).toEqual([
      'app-icon',
      'launch-at-login',
      'menu-bar',
      'unsigned-dmg',
      'local-runtimes',
      'signing-notarization'
    ])
  })

  it('marks launch at login as app-supported', () => {
    expect(releaseChecklistById('launch-at-login')).toMatchObject({
      status: 'implemented'
    })
  })

  it('marks unsigned DMG builds as configured for local testing', () => {
    expect(releaseChecklistById('unsigned-dmg')).toMatchObject({
      status: 'implemented'
    })
  })

  it('marks icon assets and signing setup as configured while credentials remain external', () => {
    expect(releaseChecklistById('app-icon')).toMatchObject({
      status: 'implemented'
    })
    expect(releaseChecklistById('local-runtimes')).toMatchObject({
      status: 'decision-documented'
    })
    expect(releaseChecklistById('signing-notarization')).toMatchObject({
      status: 'needs-credentials'
    })
  })
})
