import { describe, expect, it } from 'vitest'
import {
  LOCAL_MODEL_STORAGE_NOTE,
  modelById,
  modelDownloadArtifacts,
  modelsByType,
  transcriptionModelIdForCatalogModel,
  voiceModelCatalog
} from '../src/shared/modelCatalog'

describe('model catalog', () => {
  it('lists cloud, local, and experimental voice models', () => {
    const locality = new Set(voiceModelCatalog().map((model) => model.locality))

    expect(locality).toEqual(new Set(['cloud', 'local', 'experimental']))
  })

  it('keeps OpenAI transcription models as cloud voice models', () => {
    expect(modelById('openai-gpt-4o-mini-transcribe')).toMatchObject({
      type: 'voice',
      locality: 'cloud',
      runtime: 'openai',
      downloadRequired: false
    })
  })

  it('does not expose the removed Whisper Fast, Standard, or Pro cards', () => {
    expect(modelById('whisper-fast')).toBeUndefined()
    expect(modelById('whisper-standard')).toBeUndefined()
    expect(modelById('whisper-pro')).toBeUndefined()
  })

  it('exposes a local whisper.cpp voice model ladder', () => {
    const localWhisperIds = voiceModelCatalog()
      .filter((model) => model.runtime === 'whisper.cpp' && model.locality === 'local')
      .map((model) => model.id)

    expect(localWhisperIds).toEqual([
      'whisper-tiny-en-q5_1',
      'whisper-tiny-multilingual-q5_1',
      'whisper-base-en-q5_1',
      'whisper-base-multilingual-q5_1',
      'whisper-small-en-q5_1',
      'whisper-small-multilingual-q5_1',
      'whisper-medium-en-q5_0'
    ])

    expect(modelById('whisper-small-en-q5_1')).toMatchObject({
      name: 'Whisper Small.en Q5',
      type: 'voice',
      locality: 'local',
      runtime: 'whisper.cpp',
      language: 'English only',
      downloadRequired: true,
      enabled: true
    })
  })

  it('keeps Parakeet experimental without depending on the paid Argmax SDK', () => {
    expect(modelById('parakeet-v3-multilingual')).toMatchObject({
      type: 'voice',
      locality: 'experimental',
      provider: 'Nvidia',
      runtime: 'sherpa-onnx',
      usesPaidSdk: false
    })
  })

  it('separates language models from voice transcription models', () => {
    const languageModels = modelsByType('language')

    expect(languageModels.map((model) => model.id)).toContain('mistral-7b-v0.1')
    expect(languageModels.every((model) => model.type === 'language')).toBe(true)
  })

  it('documents where local models will be stored', () => {
    expect(LOCAL_MODEL_STORAGE_NOTE).toContain('Application Support')
  })

  it('maps only OpenAI cloud voice catalog entries to OpenAI transcription model ids', () => {
    expect(
      transcriptionModelIdForCatalogModel(modelById('openai-gpt-4o-mini-transcribe'))
    ).toBe('gpt-4o-mini-transcribe')
    expect(transcriptionModelIdForCatalogModel(modelById('whisper-pro'))).toBeUndefined()
    expect(transcriptionModelIdForCatalogModel(modelById('mistral-7b-v0.1'))).toBeUndefined()
  })

  it('declares downloadable artifacts for local voice models', () => {
    expect(modelDownloadArtifacts('whisper-fast')).toEqual([])
    expect(modelDownloadArtifacts('whisper-standard')).toEqual([])
    expect(modelDownloadArtifacts('whisper-pro')).toEqual([])
    expect(modelDownloadArtifacts('whisper-tiny-en-q5_1')).toEqual([
      expect.objectContaining({
        fileName: 'ggml-tiny.en-q5_1.bin',
        sourceUrl: expect.stringContaining('huggingface.co/ggerganov/whisper.cpp')
      })
    ])
    expect(modelDownloadArtifacts('whisper-medium-en-q5_0')).toEqual([
      expect.objectContaining({
        fileName: 'ggml-medium.en-q5_0.bin',
        bytes: 539_225_533,
        sourceUrl: expect.stringContaining('huggingface.co/ggerganov/whisper.cpp')
      })
    ])
    expect(modelDownloadArtifacts('parakeet-v2')).toEqual([
      expect.objectContaining({
        fileName: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2',
        sourceUrl:
          'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2'
      })
    ])
    expect(modelDownloadArtifacts('mistral-7b-v0.1')).toEqual([])
  })
})
