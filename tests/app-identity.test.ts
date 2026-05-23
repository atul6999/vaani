import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { configureAppIdentity, appUserDataPath } from '../src/main/app-identity'

describe('app identity', () => {
  it('uses the product name for user data and Safe Storage identity', () => {
    const calls: string[] = []

    configureAppIdentity(
      {
        getPath: () => '/Users/example/Library/Application Support',
        setName: (name) => calls.push(`name:${name}`),
        setPath: (name, path) => calls.push(`${name}:${path}`)
      },
      {
        mkdirSync: (path) => calls.push(`mkdir:${path}`)
      }
    )

    const userDataPath = join('/Users/example/Library/Application Support', 'Vaani')
    expect(appUserDataPath('/Users/example/Library/Application Support')).toBe(userDataPath)
    expect(calls).toEqual([
      'name:Vaani',
      `mkdir:${userDataPath}`,
      `userData:${userDataPath}`
    ])
  })
})
