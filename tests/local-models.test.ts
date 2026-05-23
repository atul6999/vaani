import { describe, expect, it } from 'vitest'
import {
  localModelProgressPercent,
  localModelStateById,
  localModelStatusLabel,
  type LocalModelState
} from '../src/shared/localModels'

const states: LocalModelState[] = [
  {
    modelId: 'parakeet-v2',
    status: 'ready',
    updatedAt: '2026-05-11T14:00:00.000Z'
  },
  {
    modelId: 'parakeet-v3-multilingual',
    status: 'downloading',
    bytesDownloaded: 128,
    bytesTotal: 512,
    updatedAt: '2026-05-11T14:01:00.000Z'
  }
]

describe('local model UI state', () => {
  it('finds persisted state by model id', () => {
    expect(localModelStateById(states, 'parakeet-v2')?.status).toBe('ready')
    expect(localModelStateById(states, 'missing-model')).toBeUndefined()
  })

  it('computes bounded download progress percentages', () => {
    expect(localModelProgressPercent(states[1])).toBe(25)
    expect(
      localModelProgressPercent({
        modelId: 'parakeet-v2',
        status: 'downloading',
        bytesDownloaded: 900,
        bytesTotal: 512,
        updatedAt: '2026-05-11T14:02:00.000Z'
      })
    ).toBe(100)
    expect(localModelProgressPercent(states[0])).toBeUndefined()
  })

  it('formats status labels for model cards', () => {
    expect(localModelStatusLabel(undefined)).toBe('Not downloaded')
    expect(localModelStatusLabel(states[0])).toBe('Ready')
    expect(localModelStatusLabel(states[1])).toBe('Downloading 25%')
    expect(
      localModelStatusLabel({
        modelId: 'parakeet-v2',
        status: 'failed',
        error: 'checksum mismatch',
        updatedAt: '2026-05-11T14:03:00.000Z'
      })
    ).toBe('Failed: checksum mismatch')
  })
})
