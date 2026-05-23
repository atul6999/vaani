import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  localModelFilePath,
  localModelsDir,
  localModelStatePath,
  readLocalModelStates,
  removeLocalModel,
  updateLocalModelDownloadProgress,
  verifyLocalModelChecksum,
  writeLocalModelState,
  type LocalModelState
} from '../src/main/local-model-store'

const tempRoots: string[] = []

function tempUserDataPath(): string {
  const root = mkdtempSync(join(tmpdir(), 'voice-poc-models-'))
  tempRoots.push(root)
  return root
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe('local model store', () => {
  it('keeps local model files under the app models directory', () => {
    const userDataPath = tempUserDataPath()

    expect(localModelsDir(userDataPath)).toBe(join(userDataPath, 'models'))
    expect(localModelStatePath(userDataPath)).toBe(join(userDataPath, 'models', 'model-state.json'))
  })

  it('returns an empty state list when no local model state exists', () => {
    expect(readLocalModelStates(tempUserDataPath())).toEqual([])
  })

  it('creates and upserts persisted state for a local model', () => {
    const userDataPath = tempUserDataPath()
    const firstState: LocalModelState = {
      modelId: 'parakeet-v2',
      status: 'downloading',
      bytesDownloaded: 128,
      bytesTotal: 512,
      updatedAt: '2026-05-11T14:00:00.000Z'
    }
    const readyState: LocalModelState = {
      modelId: 'parakeet-v2',
      status: 'ready',
      bytesDownloaded: 512,
      bytesTotal: 512,
      updatedAt: '2026-05-11T14:01:00.000Z'
    }

    expect(writeLocalModelState(userDataPath, firstState)).toEqual([firstState])
    expect(writeLocalModelState(userDataPath, readyState)).toEqual([readyState])
    expect(readLocalModelStates(userDataPath)).toEqual([readyState])
    expect(JSON.parse(readFileSync(localModelStatePath(userDataPath), 'utf8'))).toEqual([readyState])
  })

  it('preserves other model states while upserting one model', () => {
    const userDataPath = tempUserDataPath()
    const parakeetV2State: LocalModelState = {
      modelId: 'parakeet-v2',
      status: 'ready',
      updatedAt: '2026-05-11T14:00:00.000Z'
    }
    const parakeetV3State: LocalModelState = {
      modelId: 'parakeet-v3-multilingual',
      status: 'failed',
      error: 'checksum mismatch',
      updatedAt: '2026-05-11T14:02:00.000Z'
    }

    writeLocalModelState(userDataPath, parakeetV2State)

    expect(writeLocalModelState(userDataPath, parakeetV3State)).toEqual([
      parakeetV2State,
      parakeetV3State
    ])
  })

  it('builds safe model artifact paths and rejects path traversal', () => {
    const userDataPath = tempUserDataPath()

    expect(localModelFilePath(userDataPath, 'parakeet-v2', 'model.bin')).toBe(
      join(userDataPath, 'models', 'parakeet-v2', 'model.bin')
    )
    expect(existsSync(join(userDataPath, 'models', 'parakeet-v2'))).toBe(true)
    expect(() => localModelFilePath(userDataPath, '../escape', 'ggml.bin')).toThrow(
      'model id contains unsafe path characters'
    )
    expect(() => localModelFilePath(userDataPath, 'parakeet-v2', '../escape.bin')).toThrow(
      'file name contains unsafe path characters'
    )
  })

  it('updates download progress state for a model', () => {
    const userDataPath = tempUserDataPath()

    expect(
      updateLocalModelDownloadProgress(userDataPath, 'parakeet-v2', 128, 512, {
        now: () => '2026-05-11T14:03:00.000Z'
      })
    ).toEqual({
      modelId: 'parakeet-v2',
      status: 'downloading',
      bytesDownloaded: 128,
      bytesTotal: 512,
      updatedAt: '2026-05-11T14:03:00.000Z'
    })
    expect(readLocalModelStates(userDataPath)).toHaveLength(1)
  })

  it('verifies model artifact checksums with sha256', () => {
    const userDataPath = tempUserDataPath()
    const filePath = localModelFilePath(userDataPath, 'parakeet-v2', 'model.bin')
    writeFileSync(filePath, 'voice-model')

    expect(
      verifyLocalModelChecksum(
        filePath,
        '57c80571266d710234a2819c2845cddc3e48abe012cbc46da329483542c4c8bb'
      )
    ).toBe(true)
    expect(verifyLocalModelChecksum(filePath, 'bad-checksum')).toBe(false)
  })

  it('deletes local model files and marks the model as not downloaded', () => {
    const userDataPath = tempUserDataPath()
    const filePath = localModelFilePath(userDataPath, 'parakeet-v2', 'model.bin')
    writeFileSync(filePath, 'voice-model')

    const state = removeLocalModel(userDataPath, 'parakeet-v2', {
      now: () => '2026-05-11T14:04:00.000Z'
    })

    expect(state).toEqual({
      modelId: 'parakeet-v2',
      status: 'not_downloaded',
      updatedAt: '2026-05-11T14:04:00.000Z'
    })
    expect(existsSync(filePath)).toBe(false)
    expect(readLocalModelStates(userDataPath)).toEqual([state])
  })
})
