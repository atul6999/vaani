import { APP_NAME } from './brand'

export type ModelType = 'voice' | 'language'
export type ModelLocality = 'cloud' | 'local' | 'experimental'
export type ModelRuntime = 'openai' | 'whisper.cpp' | 'sherpa-onnx' | 'llama.cpp'
export type ModelChecksumAlgorithm = 'sha1' | 'sha256'

export interface ModelDownloadArtifact {
  fileName: string
  sourceUrl: string
  bytes?: number
  checksum?: {
    algorithm: ModelChecksumAlgorithm
    value: string
  }
}

export interface ModelCatalogEntry {
  id: string
  name: string
  description: string
  type: ModelType
  locality: ModelLocality
  provider: string
  runtime: ModelRuntime
  poweredBy: string
  bestFor: string
  sizeMb?: number
  language?: string
  speed: 1 | 2 | 3 | 4 | 5
  accuracy: 1 | 2 | 3 | 4 | 5
  translation: boolean
  downloadRequired: boolean
  supportsRealtime: boolean
  usesPaidSdk: boolean
  enabled: boolean
  artifacts?: ModelDownloadArtifact[]
}

export const LOCAL_MODEL_STORAGE_NOTE =
  `Local models are stored in ~/Library/Application Support/${APP_NAME}/models.`

const WHISPER_CPP_MODEL_BASE_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main'

function localWhisperModel({
  id,
  name,
  description,
  bestFor,
  fileName,
  bytes,
  sizeMb,
  language,
  speed,
  accuracy,
  checksum
}: {
  id: string
  name: string
  description: string
  bestFor: string
  fileName: string
  bytes: number
  sizeMb: number
  language: string
  speed: ModelCatalogEntry['speed']
  accuracy: ModelCatalogEntry['accuracy']
  checksum?: ModelDownloadArtifact['checksum']
}): ModelCatalogEntry {
  return {
    id,
    name,
    description,
    type: 'voice',
    locality: 'local',
    provider: 'OpenAI Whisper',
    runtime: 'whisper.cpp',
    poweredBy: 'GGML',
    bestFor,
    sizeMb,
    language,
    speed,
    accuracy,
    translation: false,
    downloadRequired: true,
    supportsRealtime: false,
    usesPaidSdk: false,
    enabled: true,
    artifacts: [
      {
        fileName,
        sourceUrl: `${WHISPER_CPP_MODEL_BASE_URL}/${fileName}?download=true`,
        bytes,
        ...(checksum ? { checksum } : {})
      }
    ]
  }
}

const MODEL_CATALOG: ModelCatalogEntry[] = [
  {
    id: 'openai-gpt-4o-mini-transcribe',
    name: 'gpt-4o-mini-transcribe',
    description: 'Fast OpenAI cloud transcription model for everyday dictation.',
    type: 'voice',
    locality: 'cloud',
    provider: 'OpenAI',
    runtime: 'openai',
    poweredBy: 'OpenAI',
    bestFor: 'Fast cloud transcription',
    language: 'Multilingual',
    speed: 5,
    accuracy: 4,
    translation: false,
    downloadRequired: false,
    supportsRealtime: false,
    usesPaidSdk: false,
    enabled: true
  },
  {
    id: 'openai-gpt-4o-transcribe',
    name: 'gpt-4o-transcribe',
    description: 'Higher-accuracy OpenAI cloud transcription model.',
    type: 'voice',
    locality: 'cloud',
    provider: 'OpenAI',
    runtime: 'openai',
    poweredBy: 'OpenAI',
    bestFor: 'High-quality cloud transcription',
    language: 'Multilingual',
    speed: 4,
    accuracy: 5,
    translation: false,
    downloadRequired: false,
    supportsRealtime: false,
    usesPaidSdk: false,
    enabled: true
  },
  localWhisperModel({
    id: 'whisper-tiny-en-q5_1',
    name: 'Whisper Tiny.en Q5',
    description: 'Small local English whisper.cpp model for offline dictation checks.',
    bestFor: 'Offline English dictation',
    fileName: 'ggml-tiny.en-q5_1.bin',
    bytes: 32_166_155,
    sizeMb: 31,
    language: 'English only',
    speed: 4,
    accuracy: 3,
    checksum: {
      algorithm: 'sha1',
      value: '3fb92ec865cbbc769f08137f22470d6b66e071b6'
    }
  }),
  localWhisperModel({
    id: 'whisper-tiny-multilingual-q5_1',
    name: 'Whisper Tiny Q5',
    description: 'Small local multilingual whisper.cpp model for quick offline checks.',
    bestFor: 'Fast multilingual offline checks',
    fileName: 'ggml-tiny-q5_1.bin',
    bytes: 32_152_673,
    sizeMb: 31,
    language: 'Multilingual',
    speed: 4,
    accuracy: 3
  }),
  localWhisperModel({
    id: 'whisper-base-en-q5_1',
    name: 'Whisper Base.en Q5',
    description: 'Balanced local English whisper.cpp model for everyday offline dictation.',
    bestFor: 'Everyday English offline dictation',
    fileName: 'ggml-base.en-q5_1.bin',
    bytes: 59_721_011,
    sizeMb: 57,
    language: 'English only',
    speed: 3,
    accuracy: 3
  }),
  localWhisperModel({
    id: 'whisper-base-multilingual-q5_1',
    name: 'Whisper Base Q5',
    description: 'Balanced local multilingual whisper.cpp model for offline dictation.',
    bestFor: 'Everyday multilingual offline dictation',
    fileName: 'ggml-base-q5_1.bin',
    bytes: 59_707_625,
    sizeMb: 57,
    language: 'Multilingual',
    speed: 3,
    accuracy: 3
  }),
  localWhisperModel({
    id: 'whisper-small-en-q5_1',
    name: 'Whisper Small.en Q5',
    description: 'Higher-accuracy local English whisper.cpp model for longer offline dictation.',
    bestFor: 'More accurate English offline dictation',
    fileName: 'ggml-small.en-q5_1.bin',
    bytes: 190_098_681,
    sizeMb: 181,
    language: 'English only',
    speed: 3,
    accuracy: 4
  }),
  localWhisperModel({
    id: 'whisper-small-multilingual-q5_1',
    name: 'Whisper Small Q5',
    description: 'Higher-accuracy local multilingual whisper.cpp model for offline dictation.',
    bestFor: 'More accurate multilingual offline dictation',
    fileName: 'ggml-small-q5_1.bin',
    bytes: 190_085_487,
    sizeMb: 181,
    language: 'Multilingual',
    speed: 3,
    accuracy: 4
  }),
  localWhisperModel({
    id: 'whisper-medium-en-q5_0',
    name: 'Whisper Medium.en Q5',
    description: 'Large local English whisper.cpp model for quality-focused offline dictation.',
    bestFor: 'Quality-focused English offline dictation',
    fileName: 'ggml-medium.en-q5_0.bin',
    bytes: 539_225_533,
    sizeMb: 514,
    language: 'English only',
    speed: 2,
    accuracy: 5
  }),
  {
    id: 'parakeet-v2',
    name: 'Parakeet',
    description: 'Experimental local Parakeet-style English speech recognition route.',
    type: 'voice',
    locality: 'experimental',
    provider: 'Nvidia',
    runtime: 'sherpa-onnx',
    poweredBy: 'sherpa-onnx',
    bestFor: 'Real-time transcription',
    sizeMb: 476,
    language: 'English only',
    speed: 5,
    accuracy: 4,
    translation: false,
    downloadRequired: true,
    supportsRealtime: true,
    usesPaidSdk: false,
    enabled: false,
    artifacts: [
      {
        fileName: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2',
        sourceUrl:
          'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2',
        bytes: 476_000_000
      }
    ]
  },
  {
    id: 'parakeet-v3-multilingual',
    name: 'Parakeet Multilingual',
    description: 'Experimental local Parakeet-style speech recognition with multilingual goals.',
    type: 'voice',
    locality: 'experimental',
    provider: 'Nvidia',
    runtime: 'sherpa-onnx',
    poweredBy: 'sherpa-onnx',
    bestFor: 'Real-time transcription',
    sizeMb: 494,
    language: 'Multilingual',
    speed: 5,
    accuracy: 4,
    translation: false,
    downloadRequired: true,
    supportsRealtime: true,
    usesPaidSdk: false,
    enabled: false,
    artifacts: [
      {
        fileName: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2',
        sourceUrl:
          'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2',
        bytes: 494_000_000
      }
    ]
  },
  {
    id: 'mistral-7b-v0.1',
    name: 'Mistral 7B v0.1',
    description: 'Local language model for rewriting messages, emails, and notes after transcription.',
    type: 'language',
    locality: 'local',
    provider: 'Mistral',
    runtime: 'llama.cpp',
    poweredBy: 'GGML',
    bestFor: 'Messages, emails',
    sizeMb: 4475,
    language: 'Multilingual',
    speed: 3,
    accuracy: 3,
    translation: false,
    downloadRequired: true,
    supportsRealtime: false,
    usesPaidSdk: false,
    enabled: false
  }
]

export function modelCatalog(): ModelCatalogEntry[] {
  return [...MODEL_CATALOG]
}

export function voiceModelCatalog(): ModelCatalogEntry[] {
  return modelsByType('voice')
}

export function modelsByType(type: ModelType): ModelCatalogEntry[] {
  return MODEL_CATALOG.filter((model) => model.type === type)
}

export function modelById(id: string): ModelCatalogEntry | undefined {
  return MODEL_CATALOG.find((model) => model.id === id)
}

export function modelDownloadArtifacts(modelId: string): ModelDownloadArtifact[] {
  return modelById(modelId)?.artifacts ?? []
}

export function transcriptionModelIdForCatalogModel(
  model: ModelCatalogEntry | undefined
): string | undefined {
  if (!model || model.type !== 'voice' || model.runtime !== 'openai') return undefined
  return model.name
}
