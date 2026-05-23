import { describe, expect, it } from 'vitest'
import {
  deleteLocalModel,
  downloadLocalModel
} from '../src/main/model-download-usecase'
import type { LocalModelState } from '../src/shared/localModels'
import type { ModelCatalogEntry } from '../src/shared/modelCatalog'

const model: ModelCatalogEntry = {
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
  enabled: true,
  artifacts: [{ fileName: 'model.bin', sourceUrl: 'https://example.test/model.bin' }]
}

const readyState: LocalModelState = {
  modelId: 'fixture-model',
  status: 'ready',
  updatedAt: '2026-05-14T09:40:00.000Z'
}

describe('model download use case', () => {
  it('downloads a known catalog model with progress forwarding', async () => {
    const progress: LocalModelState[] = []
    const state = await downloadLocalModel('fixture-model', {
      userDataPath: '/tmp/voice-user-data',
      modelById: (modelId) => (modelId === model.id ? model : undefined),
      downloadArtifacts: async (options) => {
        expect(options.userDataPath).toBe('/tmp/voice-user-data')
        expect(options.model).toBe(model)
        options.onProgress?.({
          modelId: model.id,
          status: 'downloading',
          updatedAt: '2026-05-14T09:39:00.000Z'
        })
        return readyState
      },
      onProgress: (nextState) => progress.push(nextState)
    })

    expect(state).toBe(readyState)
    expect(progress).toEqual([
      {
        modelId: 'fixture-model',
        status: 'downloading',
        updatedAt: '2026-05-14T09:39:00.000Z'
      }
    ])
  })

  it('throws a clear error for an unknown model id', async () => {
    await expect(
      downloadLocalModel('missing-model', {
        userDataPath: '/tmp/voice-user-data',
        modelById: () => undefined,
        downloadArtifacts: async () => readyState
      })
    ).rejects.toThrow('Unknown local model: missing-model')
  })

  it('deletes a model through the local store adapter', () => {
    const notDownloadedState: LocalModelState = {
      modelId: 'fixture-model',
      status: 'not_downloaded',
      updatedAt: '2026-05-14T09:41:00.000Z'
    }

    expect(
      deleteLocalModel('fixture-model', {
        userDataPath: '/tmp/voice-user-data',
        removeModel: (userDataPath, modelId) => {
          expect(userDataPath).toBe('/tmp/voice-user-data')
          expect(modelId).toBe('fixture-model')
          return notDownloadedState
        }
      })
    ).toBe(notDownloadedState)
  })
})
