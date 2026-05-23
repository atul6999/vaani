import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { getPreloadScriptPath } from '../src/main/paths'

describe('getPreloadScriptPath', () => {
  test('matches electron-vite preload output extension', () => {
    expect(getPreloadScriptPath('/app/out/main')).toBe(
      join('/app/out/main', '../preload/preload.cjs')
    )
  })
})
