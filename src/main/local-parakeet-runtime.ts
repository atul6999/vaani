import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult
} from '../shared/openai'
import { modelDownloadArtifacts } from '../shared/modelCatalog'
import { localModelFilePath } from './local-model-store'

interface ExecFileResult {
  stdout: string
  stderr: string
}

type ExecFileLike = (file: string, args: string[]) => Promise<ExecFileResult>

interface SherpaWave {
  sampleRate: number
  samples: Float32Array
}

interface SherpaStream {
  acceptWaveform: (wave: SherpaWave) => void
}

interface SherpaRecognizer {
  createStream: () => SherpaStream
  decode: (stream: SherpaStream) => void
  getResult: (stream: SherpaStream) => unknown
}

interface SherpaOnnxModule {
  OfflineRecognizer: new (config: unknown) => SherpaRecognizer
  readWave: (filename: string, enableExternalBuffer?: boolean) => SherpaWave
}

interface LocalParakeetOptions {
  userDataPath: string
  modelId: string
  workDir: string
  execFile?: ExecFileLike
  loadSherpaOnnx?: () => SherpaOnnxModule
}

const execFileAsync = promisify(execFile) as ExecFileLike
const nodeRequire = createRequire(import.meta.url)

export async function transcribeWithLocalParakeet(
  request: AudioTranscriptionRequest,
  options: LocalParakeetOptions
): Promise<AudioTranscriptionResult> {
  if (!request.mimeType.includes('wav')) {
    throw new Error('Local Parakeet requires WAV audio')
  }

  const modelDir = await ensureParakeetModelDir(options)
  mkdirSync(options.workDir, { recursive: true })

  const audioPath = join(options.workDir, `parakeet-${Date.now()}.wav`)
  writeFileSync(audioPath, Buffer.from(request.audio))

  try {
    const sherpaOnnx = (options.loadSherpaOnnx ?? loadSherpaOnnxNode)()
    const recognizer = new sherpaOnnx.OfflineRecognizer(createParakeetRecognizerConfig(modelDir))
    const stream = recognizer.createStream()
    const wave = sherpaOnnx.readWave(audioPath, false)

    stream.acceptWaveform({ sampleRate: wave.sampleRate, samples: wave.samples })
    recognizer.decode(stream)

    const transcript = resultText(recognizer.getResult(stream))
    if (!transcript) {
      throw new Error('Local Parakeet produced no transcript')
    }

    return { transcript }
  } finally {
    rmSync(audioPath, { force: true })
  }
}

export async function ensureParakeetModelDir({
  userDataPath,
  modelId,
  execFile = execFileAsync
}: Pick<LocalParakeetOptions, 'userDataPath' | 'modelId' | 'execFile'>): Promise<string> {
  const artifact = modelDownloadArtifacts(modelId).find((entry) => entry.fileName.endsWith('.tar.bz2'))
  if (!artifact) {
    throw new Error(`No Parakeet download artifact is configured for ${modelId}`)
  }

  const archivePath = localModelFilePath(userDataPath, modelId, artifact.fileName)
  if (!existsSync(archivePath)) {
    throw new Error('Local Parakeet model is not downloaded')
  }

  const modelRoot = dirname(archivePath)
  const extractedDir = join(modelRoot, basename(artifact.fileName, '.tar.bz2'))
  if (hasParakeetModelFiles(extractedDir)) {
    return extractedDir
  }

  await execFile('/usr/bin/tar', ['-xjf', archivePath, '-C', modelRoot])
  if (!hasParakeetModelFiles(extractedDir)) {
    throw new Error('Local Parakeet model archive did not contain the expected files')
  }

  return extractedDir
}

export function createParakeetRecognizerConfig(modelDir: string): unknown {
  return {
    featConfig: {
      sampleRate: 16000,
      featureDim: 80
    },
    modelConfig: {
      transducer: {
        encoder: join(modelDir, 'encoder.int8.onnx'),
        decoder: join(modelDir, 'decoder.int8.onnx'),
        joiner: join(modelDir, 'joiner.int8.onnx')
      },
      tokens: join(modelDir, 'tokens.txt'),
      numThreads: 2,
      provider: 'cpu',
      debug: 0,
      modelType: 'nemo_transducer'
    }
  }
}

export function loadSherpaOnnxNode(): SherpaOnnxModule {
  ensureSherpaNativeLibraryPath()
  return nodeRequire('sherpa-onnx-node') as SherpaOnnxModule
}

function ensureSherpaNativeLibraryPath(): void {
  if (process.platform !== 'darwin') return

  const platformPackageName = `sherpa-onnx-${process.platform}-${process.arch}`
  const packageJsonPath = nodeRequire.resolve('sherpa-onnx-node/package.json')
  const nativeDir = resolve(dirname(packageJsonPath), '..', platformPackageName)
  const current = process.env.DYLD_LIBRARY_PATH ?? ''

  if (existsSync(nativeDir) && !current.includes(nativeDir)) {
    process.env.DYLD_LIBRARY_PATH = current ? `${nativeDir}:${current}` : nativeDir
  }
}

function hasParakeetModelFiles(modelDir: string): boolean {
  return ['encoder.int8.onnx', 'decoder.int8.onnx', 'joiner.int8.onnx', 'tokens.txt'].every(
    (fileName) => existsSync(join(modelDir, fileName))
  )
}

function resultText(result: unknown): string {
  if (typeof result === 'string') return result.trim()
  if (result && typeof result === 'object') {
    const text = (result as { text?: unknown }).text
    if (typeof text === 'string') return text.trim()
  }
  return ''
}
