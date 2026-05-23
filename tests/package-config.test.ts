import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

interface PackageJson {
  scripts?: Record<string, string>
  devDependencies?: Record<string, string>
  build?: {
    appId?: string
    productName?: string
    npmRebuild?: boolean
    directories?: { output?: string }
    files?: string[]
    asarUnpack?: string[]
    mac?: {
      category?: string
      hardenedRuntime?: boolean
      icon?: string
      entitlements?: string
      entitlementsInherit?: string
      notarize?: boolean
      target?: Array<{ target: string; arch: string[] }>
      extendInfo?: Record<string, string>
    }
    afterSign?: string
    dmg?: {
      artifactName?: string
    }
  }
}

function readPackageJson(): PackageJson {
  return JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as PackageJson
}

describe('package build config', () => {
  it('has macOS packaging scripts backed by electron-builder', () => {
    const packageJson = readPackageJson()

    expect(packageJson.scripts?.['pack:mac']).toContain('electron-builder')
    expect(packageJson.scripts?.['release:prepare']).toBe('node scripts/prepare-dmg-build.mjs')
    expect(packageJson.scripts?.['dist:mac']).toContain('release:prepare')
    expect(packageJson.scripts?.['dist:mac']).toContain('electron-builder')
    expect(packageJson.scripts?.['dist:mac']).toContain('CSC_IDENTITY_AUTO_DISCOVERY=false')
    expect(packageJson.scripts?.['dist:mac:signed']).toContain('release:prepare')
    expect(packageJson.scripts?.['dist:mac:signed']).toContain('electron-builder')
    expect(packageJson.devDependencies?.['electron-builder']).toBeDefined()
    expect(packageJson.devDependencies?.['@electron/notarize']).toBeDefined()
  })

  it('builds a local DMG with release assets without bundling source, logs, env files, or local models', () => {
    const packageJson = readPackageJson()

    expect(packageJson.build).toMatchObject({
      appId: 'com.mmt.vaani',
      productName: 'Vaani',
      npmRebuild: false,
      directories: {
        output: 'release'
      },
      mac: {
        category: 'public.app-category.productivity',
        icon: 'build/icon.icns',
        hardenedRuntime: true,
        entitlements: 'build/entitlements.mac.plist',
        entitlementsInherit: 'build/entitlements.mac.inherit.plist',
        notarize: false,
        extendInfo: {
          NSMicrophoneUsageDescription:
            'Vaani records speech so it can transcribe and paste dictated text.'
        }
      },
      afterSign: 'scripts/notarize-mac.cjs',
      dmg: {
        artifactName: 'Vaani-${version}-${arch}.${ext}'
      }
    })
    expect(packageJson.build?.files).toEqual(
      expect.arrayContaining([
        'out/**/*',
        '!**/.env*',
        '!logs/**/*',
        '!tests/**/*',
        '!src/**/*',
        '!models/**/*',
        '!resources/local-models/**/*'
      ])
    )
    expect(packageJson.build?.asarUnpack).toEqual(expect.arrayContaining(['**/*.node']))
    expect(packageJson.build?.mac?.target).toEqual(
      expect.arrayContaining([{ target: 'dmg', arch: ['arm64'] }])
    )
  })

  it('keeps release support files in the repository', () => {
    expect(existsSync(join(process.cwd(), 'build/icon.icns'))).toBe(true)
    expect(existsSync(join(process.cwd(), 'build/entitlements.mac.plist'))).toBe(true)
    expect(existsSync(join(process.cwd(), 'build/entitlements.mac.inherit.plist'))).toBe(true)
    expect(existsSync(join(process.cwd(), 'scripts/prepare-dmg-build.mjs'))).toBe(true)
    expect(existsSync(join(process.cwd(), 'scripts/notarize-mac.cjs'))).toBe(true)
  })
})
