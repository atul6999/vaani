import type { DictationMode } from './dictationModes'
import { modelById, transcriptionModelIdForCatalogModel } from './modelCatalog'

export type ModeTranscriptionEngineId = 'openai-cloud' | 'local-whisper' | 'local-parakeet'

export interface ModeRuntimeSelection {
  engineId: ModeTranscriptionEngineId
  transcriptionModel?: string
  language: string
}

export function runtimeSelectionForMode(mode: DictationMode): ModeRuntimeSelection {
  const model = modelById(mode.voiceModelId)
  const transcriptionModel = transcriptionModelIdForCatalogModel(model)

  if (!model) {
    return {
      engineId: 'openai-cloud',
      language: mode.language
    }
  }

  if (transcriptionModel) {
    return {
      engineId: 'openai-cloud',
      transcriptionModel,
      language: mode.language
    }
  }

  if (model?.runtime === 'sherpa-onnx') {
    return {
      engineId: 'local-parakeet',
      language: mode.language
    }
  }

  if (model.type === 'voice' && model.runtime === 'whisper.cpp') {
    return {
      engineId: 'local-whisper',
      language: mode.language
    }
  }

  return {
    engineId: 'openai-cloud',
    language: mode.language
  }
}
