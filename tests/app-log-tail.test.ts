import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readAppLogTail } from '../src/main/app-log'

let tempDir: string | undefined

afterEach(() => {
  if (tempDir) rmSync(tempDir, { recursive: true, force: true })
  tempDir = undefined
})

describe('app log tail', () => {
  it('returns the newest log lines up to the requested limit', () => {
    tempDir = mkdtempSync(join(tmpdir(), 'voice-log-'))
    const path = join(tempDir, 'voice-poc.log')
    writeFileSync(path, ['one', 'two', 'three'].join('\n'))

    expect(readAppLogTail(path, 2)).toEqual(['two', 'three'])
  })

  it('returns an empty list when the log file is missing', () => {
    expect(readAppLogTail('/tmp/missing-voice-poc.log', 20)).toEqual([])
  })
})
