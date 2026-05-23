import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { downloadLocalModelArtifacts } from '../src/main/local-model-download'
import { localModelFilePath, readLocalModelStates } from '../src/main/local-model-store'
import type { ModelCatalogEntry } from '../src/shared/modelCatalog'

const tempRoots: string[] = []

function tempUserDataPath(): string {
  const root = mkdtempSync(join(tmpdir(), 'voice-poc-download-'))
  tempRoots.push(root)
  return root
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

const downloadableModel: ModelCatalogEntry = {
  id: 'fixture-model',
  name: 'Fixture',
  description: 'Fixture model',
  type: 'voice',
  locality: 'local',
  provider: 'Fixture',
  runtime: 'whisper.cpp',
  poweredBy: 'GGML',
  bestFor: 'Tests',
  speed: 5,
  accuracy: 3,
  translation: false,
  downloadRequired: true,
  supportsRealtime: false,
  usesPaidSdk: false,
  enabled: false,
  artifacts: [
    {
      fileName: 'model.bin',
      sourceUrl: 'https://example.test/model.bin',
      bytes: 11,
      checksum: {
        algorithm: 'sha256',
        value: 'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9'
      }
    }
  ]
}

describe('local model downloader', () => {
  it('downloads artifacts into the app model directory and marks the model ready', async () => {
    const userDataPath = tempUserDataPath()
    const progress: Array<{ bytesDownloaded?: number; bytesTotal?: number }> = []

    const state = await downloadLocalModelArtifacts({
      userDataPath,
      model: downloadableModel,
      now: () => '2026-05-11T18:00:00.000Z',
      onProgress: (nextState) => progress.push(nextState),
      fetchArtifact: async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: { 'content-length': '11' },
        body: [Buffer.from('hello '), Buffer.from('world')]
      })
    })

    const filePath = localModelFilePath(userDataPath, 'fixture-model', 'model.bin')
    expect(state.error).toBeUndefined()
    expect(state).toMatchObject({ status: 'ready' })
    expect(readFileSync(filePath, 'utf8')).toBe('hello world')
    expect(existsSync(`${filePath}.download`)).toBe(false)
    expect(state).toMatchObject({
      modelId: 'fixture-model',
      status: 'ready',
      bytesDownloaded: 11,
      bytesTotal: 11,
      artifactCount: 1,
      updatedAt: '2026-05-11T18:00:00.000Z'
    })
    expect(progress.at(-1)).toMatchObject({ bytesDownloaded: 11, bytesTotal: 11 })
    expect(readLocalModelStates(userDataPath)).toEqual([state])
  })

  it('marks the model failed and removes partial files when a download fails', async () => {
    const userDataPath = tempUserDataPath()

    const state = await downloadLocalModelArtifacts({
      userDataPath,
      model: downloadableModel,
      now: () => '2026-05-11T18:01:00.000Z',
      fetchArtifact: async () => ({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        headers: {},
        body: []
      })
    })

    const filePath = localModelFilePath(userDataPath, 'fixture-model', 'model.bin')
    expect(existsSync(filePath)).toBe(false)
    expect(state).toMatchObject({
      modelId: 'fixture-model',
      status: 'failed',
      error: 'Download failed with HTTP 404 Not Found',
      updatedAt: '2026-05-11T18:01:00.000Z'
    })
  })
})
